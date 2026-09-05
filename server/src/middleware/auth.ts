import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'civic_sense_secret_key_2026';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

export const generateToken = (userId: string): string => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '30d' });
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
