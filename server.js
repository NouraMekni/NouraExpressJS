import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import connectDB from './src/config/database.js';
import swaggerSpec from './src/config/swagger.js';
import { errorHandler } from './src/middleware/errorHandler.js';

// Import routes
import authRoutes from './src/routes/authRoutes.js';
import userRoutes from './src/routes/userRoutes.js';
import clientRoutes from './src/routes/clientRoutes.js';
import invoiceRoutes from './src/routes/invoiceRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import collectionActionRoutes from './src/routes/collectionActionRoutes.js';
import statisticsRoutes from './src/routes/statisticsRoutes.js';

// Load environment variables
dotenv.config();

// Connect to database
// Note: Tests will handle their own database connection
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

// Initialize Express app
const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
}));

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Bienvenue sur l\'API Recouvra+',
    version: '1.0.0',
    documentation: '/api-docs',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/collection-actions', collectionActionRoutes);
app.use('/api/statistics', statisticsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Start server only if not in test environment
const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    console.log(`API Documentation: http://localhost:${PORT}/api-docs`);
  });
}

export default app;
