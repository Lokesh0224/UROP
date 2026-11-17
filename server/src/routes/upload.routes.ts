import { signUpload } from '../middleware/signUpload.js';
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getUploadsDirectory, imageUpload } from '../services/uploads.js';

export function createCitizenUploadRouter(directory = getUploadsDirectory()) {
  const router = Router();
  router.post('/sign', protect, signUpload('issue'));
  router.post('/', protect, imageUpload(directory, 'issue', 10 * 1024 * 1024, ['jpg', 'png', 'gif', 'webp'], true), (req, res) => {
    res.status(200).json({
      message: 'Image uploaded successfully',
      imageUrl: res.locals.uploadUrl || `/uploads/${req.file!.filename}`,
      filename: req.file!.filename,
    });
  });
  return router;
}
export default createCitizenUploadRouter();
