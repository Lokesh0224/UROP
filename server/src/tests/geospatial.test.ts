import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Issue } from '../models/Issue.js';
import { backfillCoordinates, rollbackCoordinates } from '../utils/backfillCoordinates.js';
import { createIssue } from '../controllers/issue.controller.js';
import { User } from '../models/User.js';

let mongoServer: MongoMemoryServer;
const center = { latitude: 16.3007, longitude: 80.4639 };

const destination = (distanceMetres: number, bearingRadians = 0): [number, number] => {
  const earthRadius = 6_371_000;
  const angularDistance = distanceMetres / earthRadius;
  const latitude = (center.latitude * Math.PI) / 180;
  const longitude = (center.longitude * Math.PI) / 180;
  const targetLatitude = Math.asin(
    Math.sin(latitude) * Math.cos(angularDistance) +
      Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearingRadians)
  );
  const targetLongitude = longitude + Math.atan2(
    Math.sin(bearingRadians) * Math.sin(angularDistance) * Math.cos(latitude),
    Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(targetLatitude)
  );
  return [(targetLongitude * 180) / Math.PI, (targetLatitude * 180) / Math.PI];
};

const issue = (name: string, longitude = center.longitude, latitude = center.latitude, category = 'Infrastructure', label = 'Pothole') => ({
  userId: new mongoose.Types.ObjectId(),
  category,
  label,
  description: name,
  severity: 'Medium' as const,
  location: {
    type: 'Point',
    coordinates: [0, 0],
    latitude,
    longitude,
    country: 'India',
    state: 'Andhra Pradesh',
    district: 'NTR',
    city: 'Vijayawada',
    locality: 'Test locality',
  },
});

const containsIndex = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false;
  if ((value as { indexName?: string }).indexName === 'location.coordinates_2dsphere') return true;
  return Object.values(value).some(containsIndex);
};

describe('Issue geospatial positions', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Issue.init();
  });

  afterEach(async () => {
    await Issue.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it('derives GeoJSON coordinates from scalar longitude and latitude', async () => {
    const saved = await Issue.create(issue('right-order', 80.4639, 16.3007));
    expect(saved.location.type).toBe('Point');
    expect(saved.location.coordinates).toEqual([80.4639, 16.3007]);
  });

  it('ignores client-supplied coordinates', async () => {
    const saved = await Issue.create(issue('untrusted-input', 80.4639, 16.3007));
    expect(saved.location.coordinates).not.toEqual([0, 0]);
    expect(saved.location.coordinates).toEqual([80.4639, 16.3007]);
  });

  it('rejects out-of-range and non-numeric scalar locations', async () => {
    await expect(Issue.create(issue('bad-latitude', 80.4639, 91))).rejects.toThrow();
    const invalid = issue('bad-longitude', 80.4639, 16.3007);
    invalid.location.longitude = Number.NaN;
    await expect(Issue.create(invalid)).rejects.toThrow();
  });

  it('rejects invalid request scalar values before user or quota database work', async () => {
    const findUser = vi.spyOn(User, 'findById');
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    await createIssue(
      {
        user: { _id: new mongoose.Types.ObjectId() },
        body: {
          category: 'Infrastructure',
          label: 'Pothole',
          description: 'Invalid coordinate',
          severity: 'Medium',
          location: { ...issue('invalid-request').location, latitude: 'not-a-number' },
        },
      } as never,
      response as never
    );
    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({ message: 'Latitude and longitude must be finite numbers within valid ranges.' });
    expect(findUser).not.toHaveBeenCalled();
    findUser.mockRestore();
  });

  it('returns only same-category-and-label documents within 100 m, nearest first, using the 2dsphere index', async () => {
    const atDistance = (name: string, metres: number, category?: string, label?: string) => {
      const [longitude, latitude] = destination(metres, Math.PI / 3);
      return issue(name, longitude, latitude, category, label);
    };
    await Issue.create([
      atDistance('zero', 0),
      atDistance('fifty', 50),
      atDistance('ninety-five', 95),
      atDistance('one-fifty', 150),
      atDistance('five-hundred', 500),
      atDistance('other-category', 50, 'Sanitation'),
      atDistance('other-label', 50, 'Crack'),
    ]);
    const query = {
      category: 'Infrastructure',
      label: 'Pothole',
      'location.coordinates': {
        $near: {
          $geometry: { type: 'Point' as const, coordinates: [center.longitude, center.latitude] },
          $maxDistance: 100,
        },
      },
    };
    const matches = await Issue.find(query).lean();
    expect(matches.map((match) => match.description)).toEqual(['zero', 'fifty', 'ninety-five']);
    const explanation = await Issue.find(query).explain('executionStats');
    expect(containsIndex(explanation)).toBe(true);
  });

  it('does not find the expected issue when latitude and longitude are swapped', async () => {
    await Issue.create(issue('right-order'));
    const matches = await Issue.find({
      category: 'Infrastructure',
      label: 'Pothole',
      'location.coordinates': {
        $near: {
          $geometry: { type: 'Point', coordinates: [center.latitude, center.longitude] },
          $maxDistance: 100,
        },
      },
    });
    expect(matches).toHaveLength(0);
  });

  it('skips documents with empty coordinates while a 2dsphere index is built', async () => {
    const collection = mongoose.connection.collection('empty_coordinate_probe');
    await collection.insertOne({ location: { type: 'Point', coordinates: [] } });
    await expect(collection.createIndex({ 'location.coordinates': '2dsphere' })).resolves.toBeDefined();
  });

  it('backfills valid scalar locations, leaves invalid records untouched, is idempotent, and rolls back', async () => {
    const validId = new mongoose.Types.ObjectId();
    const invalidId = new mongoose.Types.ObjectId();
    await Issue.collection.insertMany([
      { ...issue('needs-backfill'), _id: validId, location: { ...issue('copy').location, type: 'Point', coordinates: [] } },
      { ...issue('invalid-scalars'), _id: invalidId, location: { ...issue('copy').location, latitude: 99, type: 'Point', coordinates: [] } },
    ]);

    const dryRun = await backfillCoordinates({ apply: false, writeBackup: false });
    expect(dryRun).toMatchObject({ totalDocuments: 2, alreadyValid: 0, toBeUpdated: 1, skippedInvalid: [invalidId.toString()] });
    expect((await Issue.collection.findOne({ _id: validId }))?.location.coordinates).toEqual([]);

    const applied = await backfillCoordinates({ apply: true, writeBackup: false });
    expect(applied.updatedIds).toEqual([validId.toString()]);
    expect((await Issue.collection.findOne({ _id: validId }))?.location.coordinates).toEqual([80.4639, 16.3007]);
    expect(await backfillCoordinates({ apply: true, writeBackup: false })).toMatchObject({ toBeUpdated: 0, updatedIds: [] });

    expect(await rollbackCoordinates(applied.updatedIds)).toBe(1);
    expect((await Issue.collection.findOne({ _id: validId }))?.location.coordinates).toEqual([]);
  });
});
