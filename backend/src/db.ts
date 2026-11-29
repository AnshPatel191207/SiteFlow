import mongoose from 'mongoose';

let cachedPromise: Promise<typeof mongoose> | null = null;

export async function connectDB(): Promise<typeof mongoose> {
  // If already connected, reuse existing connection
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // If connection is in progress, await it
  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }

  mongoose.set('strictQuery', true);

  cachedPromise = mongoose
    .connect(uri, {
      // Do not disable bufferCommands; allow Mongoose to buffer commands while connecting
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 15000,
    })
    .then((m) => {
      // eslint-disable-next-line no-console
      console.log('[db] Connected to MongoDB');
      // Drop legacy stale unique index on bookings.bookingId if it exists
      m.connection.collection('bookings').dropIndex('bookingId_1').catch(() => {});
      return m;
    })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });

  return cachedPromise;
}

