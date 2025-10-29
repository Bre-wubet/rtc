/**
 * Environment Configuration
 * Loads and validates environment variables
 */
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '../../.env') });

export const config = {
  // Server
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  databaseUrl: process.env.DATABASE_URL,
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'change-this-secret',
  jwtExpiration: process.env.JWT_EXPIRATION || '7d',
  
  // Redis
  redisHost: process.env.REDIS_HOST || 'localhost',
  redisPort: process.env.REDIS_PORT || 6379,
  redisPassword: process.env.REDIS_PASSWORD,
  
  // CORS - Support multiple frontend ports for development
  allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:8080',
    'http://localhost:4000'
  ],
  
  // TURN Server
  turnUrls: process.env.TURN_URLS?.split(',') || [],
  turnUsername: process.env.TURN_USERNAME,
  turnCredential: process.env.TURN_CREDENTIAL,
  
  // SMS Provider (optional)
  smsProvider: process.env.SMS_PROVIDER || 'twilio',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER,
  
  // Mediasoup (optional)
  mediasoupEnabled: process.env.MEDIASOUP_ENABLED === 'true',
  mediasoupWorkerProcesses: parseInt(process.env.MEDIASOUP_WORKER_PROCESSES || '1'),
  
  // Recording
  recordingsPath: process.env.RECORDINGS_PATH || './storage/recordings',
  
  // Rate Limiting - More lenient for development
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'), // 1 minute  
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '200'), // Allow more requests
};

// Validate required variables
const requiredVars = ['DATABASE_URL', 'JWT_SECRET'];

for (const varName of requiredVars) {
  if (!process.env[varName]) {
    console.warn(`Warning: ${varName} is not set`);
  }
}

export default config;

