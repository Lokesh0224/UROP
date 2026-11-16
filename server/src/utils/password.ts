import bcrypt from 'bcryptjs';
import { pbkdf2, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(pbkdf2);
export const isLegacyPasswordHash = (hash: string): boolean => /^[a-f0-9]{128}$/i.test(hash);

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password, 12);

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  if (isLegacyPasswordHash(hash)) {
    const candidate = await deriveKey(password, 'civic_sense_salt_2026', 1000, 64, 'sha512');
    return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
  }
  if (!/^\$2[aby]\$/.test(hash)) return false;
  return bcrypt.compare(password, hash);
};
