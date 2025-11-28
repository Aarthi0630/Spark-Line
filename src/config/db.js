import mongoose from 'mongoose';

/**
 * connectDB
 * Attempts to connect to MongoDB using process.env.MONGO_URI.
 * If MONGO_URI is not set, logs a warning and returns without throwing so the app
 * can still run in environments where Mongo is not configured (useful for local dev).
 */
export default async function connectDB() {
  // Support multiple environment variable names to be tolerant of different setups.
  // Priority: MONGO_URI (common), then MONGO_CONNECT_STRING (your .env), then MONGO_CONNECT_URI
  const uri = process.env.MONGO_URI || process.env.MONGO_CONNECT_STRING || process.env.MONGO_CONNECT_URI;
  if (!uri) {
    console.log('⚠️  No Mongo connection string provided (MONGO_URI / MONGO_CONNECT_STRING). Skipping database connection.');
    return;
  }

  try {
    // Attempt to connect. Let errors bubble so caller can handle fatal connection issues if desired.
    await mongoose.connect(uri, {
      // Keep options minimal; mongoose v6+ sets sensible defaults.
    });
    console.log('✅ MongoDB connected');
  } catch (err) {
    // Log error but rethrow so calling code can decide whether to exit or continue.
    console.error('❌ MongoDB connection error (redacted):', err.message || err);
    throw err;
  }
}
