import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectToMongoUri } from '../config/db.js';
import { Issue } from '../models/Issue.js';

type LocationRecord = {
  _id: mongoose.Types.ObjectId;
  location?: {
    type?: unknown;
    coordinates?: unknown;
    latitude?: unknown;
    longitude?: unknown;
  };
};

export type BackfillReport = {
  totalDocuments: number;
  alreadyValid: number;
  toBeUpdated: number;
  skippedInvalid: string[];
  updatedIds: string[];
  backupFile?: string;
};

const hasValidScalars = (location: LocationRecord['location']): location is Required<Pick<NonNullable<LocationRecord['location']>, 'latitude' | 'longitude'>> & NonNullable<LocationRecord['location']> =>
  typeof location?.latitude === 'number' &&
  Number.isFinite(location.latitude) &&
  location.latitude >= -90 &&
  location.latitude <= 90 &&
  typeof location.longitude === 'number' &&
  Number.isFinite(location.longitude) &&
  location.longitude >= -180 &&
  location.longitude <= 180;

const hasExpectedPosition = (location: LocationRecord['location']): boolean =>
  hasValidScalars(location) &&
  location.type === 'Point' &&
  Array.isArray(location.coordinates) &&
  location.coordinates.length === 2 &&
  location.coordinates[0] === location.longitude &&
  location.coordinates[1] === location.latitude;

export const backfillCoordinates = async ({
  apply = false,
  writeBackup = true,
}: {
  apply?: boolean;
  writeBackup?: boolean;
} = {}): Promise<BackfillReport> => {
  const documents = await Issue.find({}, { _id: 1, location: 1 }).lean<LocationRecord[]>();
  const skippedInvalid: string[] = [];
  const updates: Array<{ id: mongoose.Types.ObjectId; coordinates: [number, number]; currentCoordinates: unknown; currentType: unknown }> = [];
  let alreadyValid = 0;

  for (const document of documents) {
    if (!hasValidScalars(document.location)) {
      skippedInvalid.push(document._id.toString());
      continue;
    }
    if (hasExpectedPosition(document.location)) {
      alreadyValid += 1;
      continue;
    }
    const location = document.location as ILocationForBackfill;
    updates.push({
      id: document._id,
      coordinates: [location.longitude, location.latitude],
      currentCoordinates: location.coordinates,
      currentType: location.type,
    });
  }

  const report: BackfillReport = {
    totalDocuments: documents.length,
    alreadyValid,
    toBeUpdated: updates.length,
    skippedInvalid,
    updatedIds: [],
  };

  if (!apply || updates.length === 0) return report;

  await Issue.bulkWrite(
    updates.map((update) => ({
      updateOne: {
        // Matching the values observed above prevents a concurrent location update from being overwritten.
        filter: {
          _id: update.id,
          'location.coordinates': update.currentCoordinates,
          'location.type': update.currentType,
        },
        update: { $set: { 'location.coordinates': update.coordinates, 'location.type': 'Point' } },
      },
    }))
  );

  const expectedUpdates = await Issue.find(
    {
      _id: { $in: updates.map((update) => update.id) },
      $or: updates.map((update) => ({
        _id: update.id,
        'location.coordinates': update.coordinates,
        'location.type': 'Point',
      })),
    },
    { _id: 1 }
  ).lean<{ _id: mongoose.Types.ObjectId }[]>();
  report.updatedIds = expectedUpdates.map((document) => document._id.toString());

  if (writeBackup && report.updatedIds.length > 0) {
    const filename = `backfill-coordinates-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const outputPath = path.resolve(process.cwd(), filename);
    await writeFile(outputPath, JSON.stringify(report.updatedIds, null, 2), 'utf8');
    report.backupFile = outputPath;
  }
  return report;
};

export const rollbackCoordinates = async (ids: string[]): Promise<number> => {
  if (ids.length === 0) return 0;
  const result = await Issue.bulkWrite(
    ids.map((id) => ({
      updateOne: {
        filter: { _id: new mongoose.Types.ObjectId(id) },
        update: { $set: { 'location.coordinates': [] } },
      },
    }))
  );
  return result.modifiedCount;
};

const printReport = (report: BackfillReport): void => {
  console.log(`Total documents: ${report.totalDocuments}`);
  console.log(`Already valid: ${report.alreadyValid}`);
  console.log(`To be updated: ${report.toBeUpdated}`);
  console.log(`Skipped as invalid: ${report.skippedInvalid.length}`);
  for (const id of report.skippedInvalid) console.log(id);
  if (report.updatedIds.length > 0) console.log(`Updated: ${report.updatedIds.length}`);
  if (report.backupFile) console.log(`Rollback file: ${report.backupFile}`);
};

const main = async (): Promise<void> => {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI must be set.');
  const [command, rollbackFile] = process.argv.slice(2);
  await connectToMongoUri(uri);
  try {
    if (command === '--rollback') {
      if (!rollbackFile) throw new Error('Provide the JSON file created by an --apply run.');
      const rollbackIds: unknown = JSON.parse(await (await import('node:fs/promises')).readFile(rollbackFile, 'utf8'));
      if (!Array.isArray(rollbackIds) || !rollbackIds.every((id) => typeof id === 'string')) {
        throw new Error('Rollback file must contain an array of document ids.');
      }
      console.log(`Rolled back: ${await rollbackCoordinates(rollbackIds)}`);
      return;
    }
    if (command && command !== '--apply') throw new Error('Use --apply or --rollback <file>.');
    printReport(await backfillCoordinates({ apply: command === '--apply' }));
  } finally {
    await mongoose.disconnect();
  }
};

type ILocationForBackfill = {
  latitude: number;
  longitude: number;
  coordinates?: unknown;
  type?: unknown;
};

if (process.argv[1]?.endsWith('backfillCoordinates.ts') || process.argv[1]?.endsWith('backfillCoordinates.js')) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Backfill failed.');
    process.exitCode = 1;
  });
}
