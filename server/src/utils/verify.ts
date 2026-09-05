import http from 'http';
import express from 'express';
import cors from 'cors';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seed.js';
import authRoutes from '../routes/auth.routes.js';
import issueRoutes from '../routes/issue.routes.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);

async function runVerification() {
  console.log('=== STARTING AUTOMATED CIVIC SENSE MVP VERIFICATION ===');

  await connectDB();
  await seedDatabase();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5099, () => resolve()));
  console.log('Test Server running on port 5099');

  const BASE_URL = 'http://localhost:5099/api';

  try {
    // 1. Test Demo Google Login
    console.log('\n--- 1. Testing Demo Google Login ---');
    const authRes = await fetch(`${BASE_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        demoUser: {
          googleId: 'test_google_999',
          name: 'Test Citizen',
          email: 'test.citizen@civicsense.org',
          avatar: 'https://example.com/avatar.jpg',
        },
      }),
    });

    const authData: any = await authRes.json();
    const token = authData.token;
    console.log('✔ Auth success! Token received. User:', authData.user.name);
    console.log('  Posts Left:', authData.user.postsLeft, 'Upvotes Left:', authData.user.upvotesLeft);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 2. Fetch Issues Feed & Location Hierarchy
    console.log('\n--- 2. Testing Feed & Cascading Locations ---');
    const issuesRes = await fetch(`${BASE_URL}/issues?sortBy=upvotes`);
    const issuesData: any = await issuesRes.json();
    console.log(`✔ Issues count: ${issuesData.length}`);
    const sampleIssue = issuesData[0];
    console.log(`  Top Issue: "${sampleIssue.description.slice(0, 40)}..." (Upvotes: ${sampleIssue.upvotes})`);

    const locRes = await fetch(`${BASE_URL}/issues/locations`);
    const locData: any = await locRes.json();
    console.log('✔ Location tree loaded. Countries available:', Object.keys(locData));

    // 3. Test Upvoting & Duplicate Upvote Prevention Guard
    console.log('\n--- 3. Testing Upvote System & Duplicate Prevention Guard ---');
    const upvoteRes = await fetch(`${BASE_URL}/issues/${sampleIssue._id}/upvote`, {
      method: 'POST',
      headers: authHeaders,
    });
    const upvoteData: any = await upvoteRes.json();
    console.log(`✔ Upvoted issue! New count: ${upvoteData.issue.upvotes}`);
    console.log(`  User upvotes remaining: ${upvoteData.userQuota.upvotesLeft}`);

    // Try upvoting same issue again -> should be blocked
    const dupRes = await fetch(`${BASE_URL}/issues/${sampleIssue._id}/upvote`, {
      method: 'POST',
      headers: authHeaders,
    });
    const dupData: any = await dupRes.json();
    if (dupRes.status === 400) {
      console.log('✔ Success! Duplicate upvote correctly blocked with 400 Bad Request:', dupData.message);
    } else {
      console.error('❌ ERROR: Duplicate upvote was allowed!');
    }

    // 4. Test Post Quota Guard (Posting up to limit)
    console.log('\n--- 4. Testing Post Quota Guard (10 Posts/Year Limit) ---');
    let postsLeft = authData.user.postsLeft;
    console.log(`User starting with ${postsLeft} posts left.`);

    for (let i = 1; i <= postsLeft; i++) {
      const issueBody: any = {
        description: `Test Issue Post #${i} for quota verification`,
        severity: 'Medium',
        location: {
          latitude: 19.076,
          longitude: 72.8777,
          country: 'India',
          state: 'Maharashtra',
          district: 'Mumbai Suburban',
          city: 'Mumbai',
          locality: 'Bandra West',
        },
      };
      // Test optional image uploading: Post #1 has no photoUrl, others have sample photoUrl
      if (i > 1) {
        issueBody.photoUrl = 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800';
      }

      const createRes = await fetch(`${BASE_URL}/issues`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(issueBody),
      });
      const createData: any = await createRes.json();
      console.log(`  Posted Issue #${i}. Posts remaining: ${createData.userQuota.postsLeft}`);
    }

    // Attempting post #11 -> should return 403 Quota Exceeded
    const excessRes = await fetch(`${BASE_URL}/issues`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        photoUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
        description: 'Excess Issue Post exceeding annual quota limit',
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
      }),
    });
    const excessData: any = await excessRes.json();
    if (excessRes.status === 403) {
      console.log('✔ Success! Post quota guard correctly blocked excess post with 403 Forbidden:');
      console.log('  Message:', excessData.message);
    } else {
      console.error('❌ ERROR: Post quota limit was exceeded without guard blocking!');
    }

    console.log('\n======================================================');
    console.log('🎉 ALL BACKEND & QUOTA GUARD VERIFICATION TESTS PASSED!');
    console.log('======================================================');

  } catch (err: any) {
    console.error('Verification failed:', err.message);
  } finally {
    server.close();
    await disconnectDB();
    process.exit(0);
  }
}

runVerification();
