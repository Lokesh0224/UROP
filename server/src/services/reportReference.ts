import mongoose, { Schema } from 'mongoose';

const Counter = mongoose.model('ReportCounter', new Schema({
  _id: { type: String, required: true },
  value: { type: Number, required: true },
}, { versionKey: false }));

export async function nextReportReference(): Promise<string> {
  let counter;
  try {
    counter = await Counter.findOneAndUpdate({ _id: 'reports' }, { $inc: { value: 1 } }, { new: true, upsert: true, setDefaultsOnInsert: false });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    // Two first submissions may race to create the counter; increment the winner.
    counter = await Counter.findOneAndUpdate({ _id: 'reports' }, { $inc: { value: 1 } }, { new: true });
  }
  if (!counter || !Number.isSafeInteger(counter.value) || counter.value < 1) throw new Error('Report reference unavailable.');
  return `AP-${String(counter.value).padStart(4, '0')}`;
}
