import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer.`);
  return value;
}

// Keep trust proxy at Express's default until the deployment's trusted hops are known.
export const createGovernmentLoginLimit = () => rateLimit({
  windowMs: positiveInteger('GOV_LOGIN_WINDOW_MS', 15 * 60 * 1000),
  limit: positiveInteger('GOV_LOGIN_MAX_ATTEMPTS', 10),
  keyGenerator: (req) => JSON.stringify([
    ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown'),
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '',
  ]),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});

// IP-only protection prevents rotating emails from bypassing the pair limiter.
// No email-only limiter: it could lock the single government account out globally.
export const createGovernmentIpLoginLimit = () => rateLimit({
  windowMs: positiveInteger('GOV_LOGIN_IP_WINDOW_MS', 15 * 60 * 1000),
  limit: positiveInteger('GOV_LOGIN_IP_MAX_ATTEMPTS', 50),
  keyGenerator: req => ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown'),
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});
