import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral fallback ONLY for local non-production runs when JWT_SECRET is omitted.
// In production, JWT_SECRET must be explicitly configured.
const devEphemeralSecret = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): Uint8Array {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 32 && !configured.startsWith('CHANGE_ME')) {
    return new TextEncoder().encode(configured);
  }
  if (isProduction) {
    throw new Error(
      'FATAL: JWT_SECRET environment variable must be set (at least 32 characters) in production.',
    );
  }
  return new TextEncoder().encode(configured || devEphemeralSecret);
}

const vercelUrl = process.env.VERCEL_URL?.trim()
  ? `https://${process.env.VERCEL_URL.trim().replace(/^https?:\/\//, '')}`
  : '';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 3001),
  appUrl: (process.env.APP_URL || process.env.VITE_APP_URL || vercelUrl || 'http://localhost:5173').replace(/\/+$/, ''),
  corsOrigins: Array.from(
    new Set(
      [
        ...(process.env.CORS_ORIGIN || 'http://localhost:5173')
          .split(',')
          .map((o) => o.trim().replace(/\/+$/, ''))
          .filter(Boolean),
        ...(vercelUrl ? [vercelUrl] : []),
      ],
    ),
  ),
  adminSetupToken: process.env.ADMIN_SETUP_TOKEN?.trim() || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || 'telly-shine-entertainment',
  },
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY?.trim() || '',
    channelHandle: process.env.YOUTUBE_CHANNEL_HANDLE?.trim() || '@TellyShineofficial456',
    channelId: process.env.YOUTUBE_CHANNEL_ID?.trim() || '',
  },
};

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret,
  );
}
