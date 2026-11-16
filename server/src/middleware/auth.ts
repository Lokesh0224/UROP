import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserRole } from '../models/User.js';

const configuredSecret = process.env.JWT_SECRET;
if (!configuredSecret && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET is required in production');
}
if (!configuredSecret && process.env.NODE_ENV !== 'production') {
  console.warn('JWT_SECRET is missing; using development fallback.');
}
const JWT_SECRET = configuredSecret || 'civic_sense_secret_key_2026';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

export const generateToken = (userId: string, expiresIn: jwt.SignOptions['expiresIn'] = '30d'): string => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn });
};

export const checkAnnualQuotaReset = async (user: any): Promise<any> => {
  const currentYear = new Date().getFullYear();
  if (user && user.lastResetYear < currentYear) {
    user.postsCountYear = 0;
    user.upvotesCountYear = 0;
    user.lastResetYear = currentYear;
    await user.save();
  }
  return user;
};

export const protect = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token: string | undefined;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string };

      const foundUser = await User.findById(decoded.id);

      if (!foundUser) {
        res.status(401).json({ message: 'User not found' });
        return;
      }

      // Automatically reset quotas if new calendar year
      const updatedUser = await checkAnnualQuotaReset(foundUser);

      req.user = updatedUser;
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, invalid token' });
      return;
    }
  } else {
    res.status(401).json({ message: 'Not authorized, no token provided' });
    return;
  }
};

export const requireRole = (...roles: UserRole[]) => (
  req: AuthenticatedRequest, res: Response, next: NextFunction,
): void => {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  if (!roles.includes(req.user.role)) {
    res.status(403).json({ message: 'Forbidden' });
    return;
  }
  next();
};

// Public reads must not reset quotas or save the loaded user.
export const optionalAuth = async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
  req.user = undefined;
  const authorization = req.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authorization.slice(7), JWT_SECRET) as { id: string };
      req.user = await User.findById(decoded.id).select('-password') ?? undefined;
    } catch { /* Invalid/expired credentials are anonymous for public reads. */ }
  }
  next();
};
