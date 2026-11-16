import 'dotenv/config';
import mongoose from 'mongoose';
import { backfillIssueStatus } from '../services/issueQuery.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--apply')) throw new Error('Only --apply is supported.');
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required; no database fallback is permitted.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, autoCreate: false, autoIndex: false });
  const apply = args.includes('--apply');
  const count = await backfillIssueStatus(apply);
  console.log(`${apply ? 'APPLIED: issues updated' : 'DRY RUN: issues missing status'}: ${count}`);
}

main().catch(() => {
  console.error('Issue status backfill failed. Check arguments and MONGODB_URI connectivity.');
  process.exitCode = 1;
}).finally(async () => { await mongoose.disconnect(); });
