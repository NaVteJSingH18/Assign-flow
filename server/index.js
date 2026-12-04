const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const studentRoutes = require('./routes/studentRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Allow requests from the React frontend (both localhost and 127.0.0.1)
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Health check endpoint to verify the server is running
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    message: 'Student Assignment Manager API is running',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);

// Return JSON for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.message);

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  if (err.name === 'ValidationError') {
    const firstMessage = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return res.status(400).json({ message: firstMessage || 'Validation error' });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate record already exists' });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

// Connect to MongoDB Atlas before starting the HTTP server
async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.error('Error: JWT_SECRET is not defined in server/.env');
    process.exit(1);
  }

  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
