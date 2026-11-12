import { User } from '../models/User.js';
import { Issue } from '../models/Issue.js';

export const seedDatabase = async () => {
  // Identify only the known demo accounts, including samples from earlier versions.
  const demoUsers = await User.find({ googleId: { $in: ['demo_user_1001', 'demo_user_1002', 'demo_user_1003'] } }).select('_id');
  if (demoUsers.length) {
    await Issue.updateMany({ userId: { $in: demoUsers.map((user) => user._id) }, isSample: { $ne: true } }, { $set: { isSample: true } });
  }
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    console.log('Database already populated. Skipping initial seed.');
    return;
  }

  console.log('Seeding database with initial demo users and civic issues...');

  const currentYear = new Date().getFullYear();

  // Create demo users
  const user1 = await User.create({
    googleId: 'demo_user_1001',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@civicsense.org',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    postsCountYear: 2,
    upvotesCountYear: 3,
    lastResetYear: currentYear,
  });

  const user2 = await User.create({
    googleId: 'demo_user_1002',
    name: 'Priya Patel',
    email: 'priya.patel@civicsense.org',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    postsCountYear: 1,
    upvotesCountYear: 5,
    lastResetYear: currentYear,
  });

  const user3 = await User.create({
    googleId: 'demo_user_1003',
    name: 'Marcus Vance',
    email: 'marcus.vance@civicsense.org',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
    postsCountYear: 1,
    upvotesCountYear: 1,
    lastResetYear: currentYear,
  });

  // Seed Civic Issues across different locations
  const sampleIssues = [
    {
      userId: user1._id,
      photoUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
      category: 'Infrastructure & Roads',
      label: 'Potholes / Damaged roads',
      description: 'Hazardous deep pothole on Main Avenue causing severe traffic slowdowns and wheel damage.',
      severity: 'High',
      location: {
        latitude: 19.076,
        longitude: 72.8777,
        country: 'India',
        state: 'Maharashtra',
        district: 'Mumbai Suburban',
        city: 'Mumbai',
        locality: 'Bandra West',
      },
      upvotes: 42,
      upvotedBy: [user2._id, user3._id],
    },
    {
      userId: user2._id,
      photoUrl: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800',
      category: 'Sanitation',
      label: 'Waste collection',
      description: 'Overflowing public waste bin near central market square. Needs immediate sanitation clearance.',
      severity: 'Medium',
      location: {
        latitude: 19.088,
        longitude: 72.835,
        country: 'India',
        state: 'Maharashtra',
        district: 'Mumbai Suburban',
        city: 'Mumbai',
        locality: 'Juhu',
      },
      upvotes: 28,
      upvotedBy: [user1._id],
    },
    {
      userId: user3._id,
      photoUrl: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=800',
      category: 'Public Safety',
      label: 'Streetlights',
      description: 'Broken streetlight pole emitting sparks on 4th Street intersection. Safety hazard for pedestrians.',
      severity: 'High',
      location: {
        latitude: 37.7749,
        longitude: -122.4194,
        country: 'United States',
        state: 'California',
        district: 'San Francisco County',
        city: 'San Francisco',
        locality: 'Mission District',
      },
      upvotes: 35,
      upvotedBy: [user1._id, user2._id],
    },
    {
      userId: user1._id,
      photoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=800',
      category: 'Infrastructure & Roads',
      label: 'Pedestrian safety',
      description: 'Faded pedestrian crosswalk markings in school zone requiring repainting for child safety.',
      severity: 'Low',
      location: {
        latitude: 28.6139,
        longitude: 77.209,
        country: 'India',
        state: 'Delhi',
        district: 'New Delhi',
        city: 'New Delhi',
        locality: 'Connaught Place',
      },
      upvotes: 14,
      upvotedBy: [],
    },
    {
      userId: user2._id,
      photoUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800',
      category: 'Infrastructure & Roads',
      label: 'Drainage',
      description: 'Clogged storm drain causing localized waterlogging after heavy rainfall.',
      severity: 'Medium',
      location: {
        latitude: 12.9716,
        longitude: 77.5946,
        country: 'India',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city: 'Bengaluru',
        locality: 'Indiranagar',
      },
      upvotes: 19,
      upvotedBy: [user3._id],
    },
  ];

  await Issue.insertMany(sampleIssues.map((issue) => ({ ...issue, isSample: true })));
  console.log('Database successfully seeded with demo civic issues!');
};
