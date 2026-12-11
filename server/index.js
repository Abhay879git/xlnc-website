import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { closeDatabase, initDatabase } from './db.js';
import apiRoutes from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

function validateEnvironment() {
  const missing = ['JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'].filter((key) => !process.env[key]?.trim());
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.ADMIN_EMAIL)) throw new Error('ADMIN_EMAIL must be a valid email address.');
  if (process.env.ADMIN_PASSWORD.length < 16) throw new Error('ADMIN_PASSWORD must be at least 16 characters.');
}

validateEnvironment();
app.set('trust proxy', 1);

if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is required in production.');
await initDatabase();

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' https: data:; media-src 'self' https: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self' https://video.bunnycdn.com; frame-src https://iframe.mediadelivery.net; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  next();
});
app.use(express.json({ limit: '32kb' }));

const rateLimits = new Map();
function rateLimit({ windowMs, max, keyPrefix }) {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${keyPrefix}:${req.ip}`;
    const entry = rateLimits.get(key);
    if (!entry || entry.resetAt <= now) rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    else if (entry.count >= max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    } else entry.count += 1;
    if (rateLimits.size > 5000) {
      for (const [entryKey, value] of rateLimits) if (value.resetAt <= now) rateLimits.delete(entryKey);
    }
    next();
  };
}
const uploadsRoot = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot, { recursive: true });
const legacyCdn = process.env.BUNNY_CDN_URL?.trim().replace(/\/+$/, '');
const migratedFile = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpe?g|png|webp|pdf|mp4|webm|mov)$/i;
const hasLegacyCdn = /^https:\/\/[a-z0-9-]+\.b-cdn\.net$/i.test(legacyCdn || '');
app.use('/uploads', express.static(uploadsRoot, { maxAge: '1d', index: false }));
app.get('/uploads/:filename', (req, res, next) => {
  const { filename } = req.params;
  if (!hasLegacyCdn || !migratedFile.test(filename)) return next();
  res.redirect(302, `${legacyCdn}/legacy-uploads/${encodeURIComponent(filename)}`);
});
app.use('/uploads', (_req, res) => res.status(404).json({ error: 'File not found.' }));
app.use('/api/admin/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, keyPrefix: 'login' }));
app.use('/api/enquiries', rateLimit({ windowMs: 15 * 60 * 1000, max: 4, keyPrefix: 'enquiry' }));
app.use('/api/chat', rateLimit({ windowMs: 60 * 1000, max: 12, keyPrefix: 'chat' }));
app.use('/api', apiRoutes);

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : (Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500);
  res.status(status).json({ error: status < 500 ? err.message : 'Server error occurred.' });
});

const server = app.listen(PORT, () => console.log('XLNC Prime server running on port ' + PORT));
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(async () => { await closeDatabase(); process.exit(0); }));
}
