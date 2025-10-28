/**
 * File Upload Utility
 * Handles file uploads using Multer
 */
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import logger from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create upload directories if they don't exist
const createUploadDirs = async () => {
  const dirs = [
    path.join(__dirname, '../storage/uploads/avatars'),
    path.join(__dirname, '../storage/uploads/messages'),
    path.join(__dirname, '../storage/uploads/files'),
  ];

  for (const dir of dirs) {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (error) {
      logger.error(`Error creating directory ${dir}:`, error);
    }
  }
};

// Initialize upload directories
createUploadDirs();

/**
 * Generate unique filename
 */
const generateFilename = (originalname) => {
  const ext = path.extname(originalname);
  const name = path.basename(originalname, ext);
  const hash = crypto.randomBytes(8).toString('hex');
  const timestamp = Date.now();
  return `${name}-${timestamp}-${hash}${ext}`;
};

/**
 * File filter for images
 */
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (JPEG, PNG, GIF, WebP)'));
  }
};

/**
 * File filter for media (images + videos)
 */
const mediaFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi|wmv/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /^(image|video)\//.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image and video files are allowed'));
  }
};

/**
 * File filter for general files
 */
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|csv|xlsx|xls/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (extname) {
    return cb(null, true);
  } else {
    cb(new Error('File type not allowed'));
  }
};

/**
 * Storage configuration for avatars
 */
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../storage/uploads/avatars'));
  },
  filename: (req, file, cb) => {
    cb(null, generateFilename(file.originalname));
  },
});

/**
 * Storage configuration for messages
 */
const messageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../storage/uploads/messages'));
  },
  filename: (req, file, cb) => {
    cb(null, generateFilename(file.originalname));
  },
});

/**
 * Storage configuration for general files
 */
const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../storage/uploads/files'));
  },
  filename: (req, file, cb) => {
    cb(null, generateFilename(file.originalname));
  },
});

/**
 * Avatar upload middleware
 */
export const uploadAvatar = multer({
  storage: avatarStorage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
}).single('avatar');

/**
 * Message media upload middleware
 */
export const uploadMessageMedia = multer({
  storage: messageStorage,
  fileFilter: mediaFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
}).single('file');

/**
 * General file upload middleware
 */
export const uploadFile = multer({
  storage: fileStorage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
  },
}).single('file');

/**
 * Multiple files upload middleware
 */
export const uploadMultipleFiles = multer({
  storage: fileStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 5, // Max 5 files
  },
}).array('files', 5);

/**
 * Delete file from storage
 */
export const deleteFile = async (filePath) => {
  try {
    await fs.unlink(filePath);
    logger.debug(`File deleted: ${filePath}`);
    return true;
  } catch (error) {
    logger.error(`Error deleting file ${filePath}:`, error);
    return false;
  }
};

/**
 * Get file URL
 */
export const getFileUrl = (filename, type = 'avatars') => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/${type}/${filename}`;
};

export default {
  uploadAvatar,
  uploadMessageMedia,
  uploadFile,
  uploadMultipleFiles,
  deleteFile,
  getFileUrl,
};

