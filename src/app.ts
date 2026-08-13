import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';

/**
 * Global rate limiter.
 *
 * Mitigates brute-force / API abuse by capping the number of requests
 * a single client (IP) can make in a given time window.
 * Disabled in the "test" environment so it doesn't interfere with the
 * integration test suite (which fires many requests in a short time).
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300, // max requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

/**
 * Creates and configures the Express application.
 *
 * Sets up middleware (CORS, JSON parsing) and routes.
 * Error handler must be the last middleware.
 * Exported for use in server.ts and testing.
 *
 * @returns Configured Express application
 *
 * @example
 * ```typescript
 * import { createApp } from './app';
 * const app = createApp();
 * ```
 */
export function createApp(): Express {
  const app = express();

  // Security middleware
  app.use(helmet()); // sets secure HTTP headers (CSP, X-Frame-Options, etc.)
  if (env.NODE_ENV !== 'test') {
    app.use('/api', apiLimiter); // throttle abusive traffic on the API surface
  }

  // Middleware
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logging
  app.use((req, res, next) => {
    logger.info({ method: req.method, url: req.url }, 'Incoming request');
    next();
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API routes
  app.use('/api', routes);

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
}

