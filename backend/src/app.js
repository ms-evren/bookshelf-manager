const express  = require('express');
const cors     = require('cors');
const morgan   = require('morgan');
const path     = require('path');
require('dotenv').config();

// Route dosyaları
const bookRoutes = require('./routes/bookRoutes');
const authRoutes = require('./routes/authRoutes');

// Swagger
const { swaggerUi, swaggerSpec } = require('./swagger/swagger');

// Merkezi hata yakalayıcı
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── Middleware'ler ──────────────────────────────────────────
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());                    // JSON body parse
app.use(express.urlencoded({ extended: true }));

// ── Statik dosyalar (frontend) ──────────────────────────────
// Frontend klasörü backend'in bir üstünde olduğu için:
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

// ── Swagger UI ──────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── API Rotaları ────────────────────────────────────────────
app.use('/api/auth',  authRoutes);
app.use('/api/books', bookRoutes);

// ── SPA Fallback ────────────────────────────────────────────
// /api dışındaki her istek index.html'e yönlenir
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '../../..', 'frontend', 'index.html'));
  }
});

// ── Merkezi Hata Yakalayıcı ─────────────────────────────────
// Tüm route'lardan SONRA tanımlanmalı
app.use(errorHandler);

module.exports = app;