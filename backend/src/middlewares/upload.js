import multer from 'multer';
import { AppError } from '../utils/errors.js';

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Máximo 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new AppError('Solo se permiten archivos de imagen.', 400));
    }
    cb(null, true);
  }
});
