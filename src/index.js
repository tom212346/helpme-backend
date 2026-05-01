// ─────────────────────────────────────────
// POINT D'ENTRÉE — HelpMe Backend
// ─────────────────────────────────────────

require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const authRoutes         = require('./routes/auth.routes');
const userRoutes         = require('./routes/user.routes');
const postRoutes         = require('./routes/post.routes');
const providerRoutes     = require('./routes/provider.routes');
const requestRoutes      = require('./routes/request.routes');
const conversationRoutes = require('./routes/conversation.routes');
const messageRoutes      = require('./routes/message.routes');
const reviewRoutes       = require('./routes/review.routes');
const errorHandler       = require('./middlewares/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares globaux ───────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ───────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/posts',         postRoutes);
app.use('/api/providers',     providerRoutes);
app.use('/api/requests',      requestRoutes);
app.use('/api/conversations',  conversationRoutes);
app.use('/api/messages',      messageRoutes);
app.use('/api/reviews',       reviewRoutes);

// ── Route santé ───────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status:  'ok',
    app:     'HelpMe API',
    version: '1.0.0',
    time:    new Date().toISOString(),
  });
});

// ── 404 ───────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

// ── Gestionnaire d'erreurs global ─────────
app.use(errorHandler);

// ── Démarrage ─────────────────────────────
// 0.0.0.0 : accessible depuis le téléphone sur le LAN (pas seulement localhost)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 HelpMe API démarré sur http://localhost:${PORT} (LAN : port ${PORT})`);
  console.log(`📋 Health check : http://localhost:${PORT}/health\n`);
});

module.exports = app;