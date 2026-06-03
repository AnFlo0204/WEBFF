require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const cors = require('cors');

const { connectDatabase } = require('./config/database');
const { bootstrapData } = require('./config/bootstrap');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'anhuynh.sid',
    secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use('/api', apiRoutes);
app.use('/api/admin', adminRoutes);

app.use(express.static(path.join(__dirname, 'public')));

/** Secret AES cho client (cùng server) — chỉ dùng trong môi trường demo */
app.get('/js/client-config.js', (req, res) => {
  const secret = process.env.AES_SECRET || process.env.SESSION_SECRET || 'dev-aes-secret';
  res.type('application/javascript');
  res.send(`window.__AES_SECRET=${JSON.stringify(secret)};`);
});

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'AN HUYNH Auth System' });
});

app.get('*', (req, res, next) => {
  if (req.path === '/admin.html') return next();
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'), (err) => {
    if (err) next();
  });
});

async function bootstrap() {
  try {
    await connectDatabase();
    await bootstrapData();
    app.listen(PORT, () => {
      console.log(`[Server] http://localhost:${PORT}`);
      console.log('[Admin]  http://localhost:' + PORT + '/admin.html');
    });
  } catch (err) {
    console.error('[Server] Khởi động thất bại:', err.message);
    process.exit(1);
  }
}

bootstrap();
