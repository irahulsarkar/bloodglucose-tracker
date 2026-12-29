import express from 'express';
import authRoutes, { requireLogin } from './auth.js';
import readingRoutes from './readings.js';
import reportRoutes from './reports.js';

const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/readings', requireLogin, readingRoutes);
app.use('/api/reports', requireLogin, reportRoutes);
app.use(express.static(`${import.meta.dirname}/../../client/dist`));

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// express needs all four arguments to treat this as an error handler
app.use((error, req, res, next) => {
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong. Please try again.' : error.message,
  });
});

export default app;
