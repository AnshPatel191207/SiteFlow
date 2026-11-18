import mongoose from 'mongoose';

let isConnected = false;

export async function connectDB(): Promise<void> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }

  mongoose.set('strictQuery', true);
  const db = await mongoose.connect(uri, {
    bufferCommands: false,
  });

  isConnected = db.connections[0].readyState === 1;
  // eslint-disable-next-line no-console
  console.log('[db] Connected to MongoDB');
}
