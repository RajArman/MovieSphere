import mongoose from 'mongoose';

let connection = null;

// Cached connection promise; reset on failure so the next request retries
// (a serverless instance must not stay broken after one failed cold start).
export const ensureDB = () => {
  if (!connection) {
    connection = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .catch((error) => {
        connection = null;
        throw error;
      });
  }
  return connection;
};

const connectDB = async () => {
  try {
    await ensureDB();
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    // On Vercel, exiting kills the function and every route fails; requests
    // retry the connection through requireDB instead.
    if (!process.env.VERCEL) process.exit(1);
  }
};

// Express middleware: answer 503 quickly (with the error class) when the
// database is unreachable, instead of crashing or buffering for 10 s.
export const requireDB = async (req, res, next) => {
  try {
    await ensureDB();
    next();
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Database unavailable',
      reason: error.name,
    });
  }
};

export default connectDB;
