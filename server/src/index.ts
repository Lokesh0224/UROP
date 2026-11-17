import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { mountUploadStatic } from './services/uploads.js';
import { connectDB } from './config/db.js';
import governmentRoutes from './routes/government.routes.js';
import authRoutes from './routes/auth.routes.js';
import issueRoutes from './routes/issue.routes.js';
import uploadRoutes from './routes/upload.routes.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
if (process.env.VERCEL) app.set('trust proxy', 1);

let databaseReady: Promise<string> | undefined;
app.use(async (_req, res, next) => {
  if (!process.env.VERCEL) { next(); return; }
  try {
    databaseReady ??= connectDB().catch(error => { databaseReady = undefined; throw error; });
    await databaseReady;
    next();
  } catch { res.status(503).json({ message: 'Database unavailable.' }); }
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded images statically
mountUploadStatic(app);

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Civic Sense API is running' });
});

// API Routes
app.use('/api/government', governmentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/upload', uploadRoutes);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Civic Sense Backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (!process.env.VERCEL) startServer();

export default app;
