import mongoose from 'mongoose';

export async function conectarMongoDB() {
  if (!process.env.MONGO_URI) return false;
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000, maxPoolSize: 5 });
    console.log('MongoDB conectado para auditoría.');
    return true;
  } catch {
    console.warn('MongoDB no está disponible para auditoría.');
    return false;
  }
}
