import 'dotenv/config';
import mongoose from 'mongoose';
import { GovernmentAccountError, provisionGovernmentAccount, validateGovernmentAccount } from '../services/governmentAccount.js';

async function main(): Promise<void> {
  const input = { email: process.env.GOV_EMAIL, password: process.env.GOV_PASSWORD, name: process.env.GOV_NAME };
  validateGovernmentAccount(input);
  if (!process.env.MONGODB_URI) throw new GovernmentAccountError('MONGODB_URI is required; no database fallback is permitted.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await provisionGovernmentAccount(input);
  console.log('Government account provisioned.');
}

main().catch((error: unknown) => {
  // Never print driver errors or input values: connection strings may contain credentials.
  console.error(error instanceof GovernmentAccountError
    ? error.message
    : 'Government account provisioning failed. Check database connectivity and unique email constraints.');
  process.exitCode = 1;
}).finally(async () => { await mongoose.disconnect(); });
