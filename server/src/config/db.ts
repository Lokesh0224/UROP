import mongoose from 'mongoose';
import type { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer: MongoMemoryServer | null = null;

export const connectToMongoUri = async (uri: string): Promise<void> => {
  await mongoose.connect(uri);
};

export const connectDB = async (): Promise<string> => {
  const uri = process.env.MONGODB_URI;
  const production = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  if (production && !uri) throw new Error('MONGODB_URI is required in production.');

  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      console.log('Connected to external MongoDB instance.');
      return uri;
    } catch {
      if (production) throw new Error('Persistent MongoDB connection failed.');
      console.warn('Could not connect to external MongoDB, falling back to in-memory database.');
    }
  }

  console.log('Starting MongoMemoryServer for standalone zero-config database...');
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  mongoMemoryServer = await MongoMemoryServer.create();
  const memUri = mongoMemoryServer.getUri();
  await mongoose.connect(memUri);
  console.log('Connected to MongoMemoryServer.');
  return memUri;
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};
