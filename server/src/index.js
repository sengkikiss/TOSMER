import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { isFirebaseEnabled, firebaseMode, projectId } from './config/firebase.js';
import { ensureSeeded } from './services/movieStore.js';
import moviesRouter from './routes/movies.js';
import youtubeRouter from './routes/youtube.js';
import userRouter from './routes/user.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'tosmerl-api',
    storage: firebaseMode,
    firebaseConnected: isFirebaseEnabled,
    firebaseProjectId: projectId,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/movies', moviesRouter);
app.use('/api/youtube', youtubeRouter);
app.use('/api/user', userRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  try {
    await ensureSeeded(false);
  } catch (err) {
    console.warn('[Seed Warning]', err.message);
  }
  app.listen(PORT, () => {
    console.log(`[TOSMERL API] Running at http://localhost:${PORT} (storage: ${firebaseMode})`);
  });
}

start();
