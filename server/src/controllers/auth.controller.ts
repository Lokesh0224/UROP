import { Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { hashPassword, verifyPassword, isLegacyPasswordHash } from '../utils/password.js';
import { User } from '../models/User.js';
import { generateToken, AuthenticatedRequest, checkAnnualQuotaReset } from '../middleware/auth.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ message: 'Name, email, and password are required' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      res.status(400).json({ message: 'An account with this email already exists' });
      return;
    }

    const currentYear = new Date().getFullYear();
    const hashedPassword = await hashPassword(password);
    const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5D866C&color=fff`;

    const user = await User.create({
      role: 'citizen',
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      avatar: defaultAvatar,
      postsCountYear: 0,
      upvotesCountYear: 0,
      lastResetYear: currentYear,
    });

    const token = generateToken(user._id.toString());

    res.status(201).json({
      token,
      user: {
        id: user._id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        postsCountYear: user.postsCountYear,
        upvotesCountYear: user.upvotesCountYear,
        lastResetYear: user.lastResetYear,
        postsLeft: Math.max(0, 10 - user.postsCountYear),
        upvotesLeft: Math.max(0, 10 - user.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
};

export const login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user || user.role === 'government') {
      res.status(400).json({ message: 'Invalid email or password' });
      return;
    }

    if (user.password) {
      if (!await verifyPassword(password, user.password)) {
        res.status(400).json({ message: 'Invalid email or password' });
        return;
      }
    } else {
      res.status(400).json({ message: 'This account uses Google Sign-In. Please sign in with Google.' });
      return;
    }

    if (user.password && isLegacyPasswordHash(user.password)) {
      try {
        user.password = await hashPassword(password);
        await user.save();
      } catch {
        console.error('Password hash upgrade failed; login will continue.');
      }
    }

    user = await checkAnnualQuotaReset(user);

    if (!user) {
      res.status(500).json({ message: 'Failed to retrieve user details' });
      return;
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      token,
      user: {
        id: user._id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        postsCountYear: user.postsCountYear,
        upvotesCountYear: user.upvotesCountYear,
        lastResetYear: user.lastResetYear,
        postsLeft: Math.max(0, 10 - user.postsCountYear),
        upvotesLeft: Math.max(0, 10 - user.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error during login', error: error.message });
  }
};

export const googleAuth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { credential } = req.body;

    let googleId = '';
    let email = '';
    let name = '';
    let avatar = '';

    if (credential) {
      try {
        const ticket = await client.verifyIdToken({
          idToken: credential,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload) {
          res.status(400).json({ message: 'Invalid Google token payload' });
          return;
        }
        googleId = payload.sub;
        email = payload.email || '';
        name = payload.name || 'Civic User';
        avatar = payload.picture || '';
      } catch (err) {
        res.status(400).json({ message: 'Google Auth verification failed' });
        return;
      }
    } else {
      res.status(400).json({ message: 'No Google credential provided' });
      return;
    }

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    const currentYear = new Date().getFullYear();

    if (user?.role === 'government') {
      res.status(403).json({ message: 'Unable to sign in with Google.' });
      return;
    }

    if (!user) {
      user = await User.create({
        googleId,
        name,
        email,
        avatar,
        postsCountYear: 0,
        upvotesCountYear: 0,
        lastResetYear: currentYear,
      });
    } else {
      if (!user.googleId) {
        user.googleId = googleId;
      }
      if (avatar && !user.avatar) {
        user.avatar = avatar;
      }
      user = await checkAnnualQuotaReset(user);
    }

    if (!user) {
      res.status(500).json({ message: 'Failed to find or create user' });
      return;
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      token,
      user: {
        id: user._id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        postsCountYear: user.postsCountYear,
        upvotesCountYear: user.upvotesCountYear,
        lastResetYear: user.lastResetYear,
        postsLeft: Math.max(0, 10 - user.postsCountYear),
        upvotesLeft: Math.max(0, 10 - user.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error during authentication', error: error.message });
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    let user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user = await checkAnnualQuotaReset(user);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.status(200).json({
      user: {
        id: user._id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        postsCountYear: user.postsCountYear,
        upvotesCountYear: user.upvotesCountYear,
        lastResetYear: user.lastResetYear,
        postsLeft: Math.max(0, 10 - user.postsCountYear),
        upvotesLeft: Math.max(0, 10 - user.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error fetching user profile', error: error.message });
  }
};
