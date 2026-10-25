import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer: MongoMemoryServer | null = null;

export const connectToMongoUri = async (uri: string): Promise<void> => {
  await mongoose.connect(uri);
};

export const connectDB = async (): Promise<string> => {
  const uri = process.env.MONGODB_URI;

  if (uri) {
    try {
      await mongoose.connect(uri);
      console.log(`Connected to MongoDB instance at ${uri}`);
      return uri;
    } catch (error) {
      console.warn('Could not connect to external MONGODB_URI, falling back to in-memory database:', error);
    }
  }

  console.log('Starting MongoMemoryServer for standalone zero-config database...');
  mongoMemoryServer = await MongoMemoryServer.create();
  const memUri = mongoMemoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`Connected to MongoMemoryServer at ${memUri}`);
  return memUri;
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};
