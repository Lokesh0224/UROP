import { User } from '../models/User.js';
import { checkAnnualQuotaReset, generateToken } from '../middleware/auth.js';
import { hashPassword, isLegacyPasswordHash, verifyPassword } from '../utils/password.js';

// Generate one real cost-12 hash per module lifetime, never once per request.
export const dummyGovernmentPasswordHash = hashPassword('dummy-government-login-comparison');

export const governmentLogin = async (email: unknown, password: unknown) => {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) return null;
  let user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || user.role !== 'government' || !user.password) {
    await verifyPassword(password, await dummyGovernmentPasswordHash);
    return null;
  }
  if (!await verifyPassword(password, user.password)) return null;
  if (isLegacyPasswordHash(user.password)) {
    try {
      user.password = await hashPassword(password);
      await user.save();
    } catch {
      console.error('Password hash upgrade failed; login will continue.');
    }
  }
  user = await checkAnnualQuotaReset(user);
  return {
    token: generateToken(String(user!._id), '8h'),
    user: {
      id: user!._id, googleId: user!.googleId, name: user!.name, email: user!.email,
      avatar: user!.avatar, role: user!.role, postsCountYear: user!.postsCountYear,
      upvotesCountYear: user!.upvotesCountYear, lastResetYear: user!.lastResetYear,
      postsLeft: Math.max(0, 10 - user!.postsCountYear), upvotesLeft: Math.max(0, 10 - user!.upvotesCountYear),
    },
  };
};
