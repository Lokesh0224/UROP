import { randomUUID } from 'node:crypto';
import { RequestHandler } from 'express';
import { cloudUploadsEnabled, signCloudUpload } from '../services/cloudinary.js';

export const signUpload = (prefix: 'issue' | 'evidence'): RequestHandler => (_req, res) => {
  if (!cloudUploadsEnabled()) { res.json({ direct: false }); return; }
  try { res.json({ direct: true, ...signCloudUpload(prefix, randomUUID()) }); }
  catch { res.status(503).json({ message: 'Photo storage unavailable.' }); }
};
