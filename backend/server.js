const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initDb } = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const eventRoutes = require('./src/routes/eventRoutes');
const { nestedRouter, directRouter } = require('./src/routes/meetingRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const { errorHandler } = require('./src/middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: '*', // Allows access from any host (e.g. localhost, Vite dev server, EC2 public IP)
  credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve local upload fallbacks statically
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Initialize database schema on startup
initDb();

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/events/:eventId/meetings', nestedRouter);
app.use('/api/meetings', directRouter);
app.use('/api/dashboard', dashboardRoutes);

// Simple healthcheck endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Event & Meeting Scheduler API is running' });
});

// Centralized error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`Local uploads route: http://localhost:${PORT}/uploads/`);
});
