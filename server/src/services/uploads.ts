import express, { Express, RequestHandler } from 'express';
import { open, rename, unlink, realpath, stat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { cloudUploadsEnabled, uploadCloudImage, verifyCloudEvidence } from './cloudinary.js';

export const getUploadsDirectory = () => path.join(process.cwd(), 'uploads');
export type ImageType = 'jpg' | 'png' | 'webp' | 'gif';
export function detectImageType(bytes: Buffer): ImageType | undefined {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes.length >= 12 && bytes.subarray(0, 4).equals(Buffer.from('RIFF')) && bytes.subarray(8, 12).equals(Buffer.from('WEBP'))) return 'webp';
  if (['GIF87a', 'GIF89a'].some(signature => bytes.subarray(0, 6).equals(Buffer.from(signature)))) return 'gif';
  return undefined;
}

export function imageUpload(directory: string, prefix: 'issue' | 'evidence', maxBytes: number,
  allowed: readonly ImageType[], citizenMetadataCheck = false): RequestHandler {
  return (req, res, next) => {
  const upload = multer({
    storage: cloudUploadsEnabled() ? multer.memoryStorage() : multer.diskStorage({
      destination: (_req, _file, cb) => { mkdir(directory, { recursive: true }).then(() => cb(null, directory), () => cb(new Error('Upload storage unavailable'), directory)); },
      // No extension is trusted until the content signature has been checked.
      filename: (_req, _file, cb) => cb(null, `${prefix}-${randomUUID()}`),
    }),
    limits: { fileSize: maxBytes, files: 1 },
    ...(citizenMetadataCheck ? { fileFilter: (_req: unknown, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      const allowedTypes = /jpeg|jpg|png|gif|webp/;
      if (allowedTypes.test(path.extname(file.originalname).toLowerCase()) && allowedTypes.test(file.mimetype)) cb(null, true);
      else cb(new Error('Only image files (jpeg, jpg, png, gif, webp) are allowed'));
    } } : {}),
  }).single('image');
    upload(req, res, async error => {
      const reject = async (status: number, message: string) => {
        if (req.file?.path) await unlink(req.file.path).catch(() => { console.error('Rejected upload cleanup failed.'); });
        res.status(status).json({ message });
      };
      if (error) { await reject(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400, 'Image upload rejected.'); return; }
      if (!req.file) { res.status(400).json({ message: 'No image file provided' }); return; }
      try {
        if (cloudUploadsEnabled()) {
          const type = detectImageType(req.file.buffer);
          if (!type || !allowed.includes(type)) { await reject(400, 'Unsupported or invalid image content.'); return; }
          req.file.filename = `${prefix}-${randomUUID()}.${type}`;
          res.locals.uploadUrl = await uploadCloudImage(req.file.buffer, req.file.filename);
          next();
          return;
        }
        const file = await open(req.file.path, 'r');
        const bytes = Buffer.alloc(12);
        let bytesRead: number;
        try { ({ bytesRead } = await file.read(bytes, 0, 12, 0)); } finally { await file.close(); }
        const type = detectImageType(bytes.subarray(0, bytesRead));
        if (!type || !allowed.includes(type)) { await reject(400, 'Unsupported or invalid image content.'); return; }
        // The detected content, never the supplied filename, determines the saved extension.
        const filename = `${req.file.filename}.${type}`;
        const target = path.join(directory, filename);
        await rename(req.file.path, target);
        req.file.filename = filename; req.file.path = target;
        req.file.mimetype = type === 'jpg' ? 'image/jpeg' : `image/${type}`;
        next();
      } catch { await reject(500, 'Image upload failed.'); }
    });
  };
}

export function mountUploadStatic(app: Express, directory = getUploadsDirectory()): void {
  // Citizen photos and government evidence remain public so citizens can view resolution photos.
  const handler = express.static(directory, { setHeaders: res => { res.setHeader('X-Content-Type-Options', 'nosniff'); } });
  app.use(['/uploads', '/api/uploads'], handler);
}

export async function canonicalEvidenceUrl(url: string, directory = getUploadsDirectory()): Promise<string> {
  if (url.startsWith('https://')) return verifyCloudEvidence(url);
  const filename = url.replace(/^\/(?:api\/)?uploads\//, '');
  if (!/^evidence-[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(filename)) throw new Error('Invalid evidence file');
  const root = await realpath(directory);
  const target = await realpath(path.resolve(root, filename));
  if (path.dirname(target) !== root || !(await stat(target)).isFile()) throw new Error('Invalid evidence file');
  return `/api/uploads/${filename}`;
}
