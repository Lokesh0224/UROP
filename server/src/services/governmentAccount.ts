import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

export class GovernmentAccountError extends Error {}

export interface GovernmentAccountInput { email?: string; password?: string; name?: string }

export function validateGovernmentAccount(input: GovernmentAccountInput): asserts input is Required<GovernmentAccountInput> {
  if (!input.email?.trim() || !input.password || !input.name?.trim()) {
    throw new GovernmentAccountError('GOV_EMAIL, GOV_PASSWORD and GOV_NAME are required.');
  }
  if (input.password.length < 12) throw new GovernmentAccountError('GOV_PASSWORD must contain at least 12 characters.');
}

export const provisionGovernmentAccount = async (input: GovernmentAccountInput) => {
  validateGovernmentAccount(input);
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing && existing.role !== 'government') {
    throw new GovernmentAccountError('Email belongs to a citizen account; refusing to promote it.');
  }
  const password = await hashPassword(input.password);
  if (existing) {
    // Match role again in the write so a concurrent role change cannot promote a citizen.
    const updated = await User.findOneAndUpdate(
      { _id: existing._id, role: 'government' },
      { $set: { name: input.name.trim(), password } },
      { new: true, runValidators: true },
    );
    if (!updated) throw new GovernmentAccountError('Account role changed; refusing to update.');
    return updated;
  }
  return User.create({ email, name: input.name.trim(), password, role: 'government', municipalityId: null });
};
