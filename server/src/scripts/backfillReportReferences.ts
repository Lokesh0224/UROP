import 'dotenv/config';
import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { nextReportReference } from '../services/reportReference.js';

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Issue.createIndexes();
  const apply = process.argv.includes('--apply');
  const missing = { reference: { $exists: false } };
  console.log(`Reports without references: ${await Issue.countDocuments(missing)}`);
  if (!apply) { console.log('Dry run. Use --apply to assign references.'); return; }
  let updated = 0;
  for await (const issue of Issue.find(missing).select('_id').sort({ createdAt: 1, _id: 1 }).lean().cursor()) {
    const reference = await nextReportReference();
    const result = await Issue.collection.updateOne({ _id: issue._id, ...missing }, { $set: { reference } });
    updated += result.modifiedCount;
  }
  console.log(`Assigned references: ${updated}`);
}
main().catch(() => { console.error('Reference migration failed; check database connectivity.'); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
