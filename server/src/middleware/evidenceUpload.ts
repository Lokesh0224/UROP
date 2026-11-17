import { RequestHandler } from 'express';
import { getUploadsDirectory, imageUpload } from '../services/uploads.js';

export const createEvidenceUpload = (directory = getUploadsDirectory()): RequestHandler[] => [
  imageUpload(directory, 'evidence', 5 * 1024 * 1024, ['jpg', 'png', 'webp']),
  (req, res) => { res.status(200).json({ url: res.locals.uploadUrl || `/api/uploads/${req.file!.filename}` }); },
];
