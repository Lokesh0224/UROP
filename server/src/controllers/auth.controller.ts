import { Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/User.js';
import { generateToken, AuthenticatedRequest, checkAnnualQuotaReset } from '../middleware/auth.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleAuth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { credential, demoUser } = req.body;

    let googleId = '';
    let email = '';
    let name = '';
    let avatar = '';

    if (demoUser) {
      googleId = demoUser.googleId || 'demo_google_1029384756';
      email = demoUser.email || 'citizen@civicsense.org';
      name = demoUser.name || 'Alex Morgan';
      avatar = demoUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
    } else if (credential) {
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
      res.status(400).json({ message: 'No Google credential or demo user provided' });
      return;
    }

    let user = await User.findOne({ googleId });
    const currentYear = new Date().getFullYear();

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
