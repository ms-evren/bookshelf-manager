const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const crypto      = require('crypto');       // Node.js built-in, no installation required
const nodemailer  = require('nodemailer');
const { pool }    = require('../config/db');
require('dotenv').config();

const SALT_ROUNDS               = 12;
const RESET_EXPIRES_MINUTES     = Number(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 30;

// ── Yardımcılar ───────────────────────────────────────────────────────────────

function validateRegisterInput({ username, email, password }) {
  const errors = [];

  if (!username || username.trim().length < 3)
    errors.push('Username must be at least 3 characters long.');
  if (username && username.trim().length > 50)
    errors.push('Username cannot exceed 50 characters.');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.push('Please enter a valid email address.');

  if (!password || password.length < 8)
    errors.push('Password must be at least 8 characters long.');
  if (password && !/[A-Z]/.test(password))
    errors.push('Password must contain at least one uppercase letter.');
  if (password && !/[0-9]/.test(password))
    errors.push('Password must contain at least one number.');

  return errors;
}

function validateLoginInput({ email, password }) {
  const errors = [];
  if (!email)    errors.push('Email is required.');
  if (!password) errors.push('Password is required.');
  return errors;
}

function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Nodemailer transporter — her çağrıda yeniden oluşturmamak için module scope'ta tutuyoruz
const transporter = nodemailer.createTransport({
  host:   process.env.MAIL_HOST,
  port:   Number(process.env.MAIL_PORT),
  secure: false,   // 587 portu STARTTLS kullanır
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

async function sendResetEmail(toEmail, resetToken) {
  // Frontend'de reset sayfasının URL'i
  const resetUrl = `http://localhost:${process.env.PORT || 3000}?token=${resetToken}#view-reset`;

  await transporter.sendMail({
    from:    process.env.MAIL_FROM,
    to:      toEmail,
    subject: 'Bookshelf Manager — Password Reset',
    html: `
      <h2>Password Reset Request</h2>
      <p>You can reset your password by clicking the link below.</p>
      <p>This link is valid for <strong>${RESET_EXPIRES_MINUTES} minutes</strong>.</p>
      <a href="${resetUrl}" style="
        display:inline-block;
        padding:10px 20px;
        background:#4f46e5;
        color:#fff;
        border-radius:6px;
        text-decoration:none;
      ">Reset My Password</a>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
  });
}

// ── Auth İşlemleri ────────────────────────────────────────────────────────────

/**
 * Yeni kullanıcı kaydı.
 * Döner: { user, token }
 */
async function register({ username, email, password }) {
  // 1. Validasyon
  const errors = validateRegisterInput({ username, email, password });
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  // 2. E-posta / kullanıcı adı daha önce alınmış mı?
  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE email = ? OR username = ?',
    [email.toLowerCase(), username.trim()]
  );
  if (existing.length > 0) {
    const err = new Error('This email or username is already in use.');
    err.status = 409;   // Conflict
    throw err;
  }

  // 3. Şifreyi hashle
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  // 4. Kullanıcıyı kaydet
  const [result] = await pool.execute(
    'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
    [username.trim(), email.toLowerCase(), password_hash]
  );

  const user  = { id: result.insertId, email: email.toLowerCase(), username: username.trim() };
  const token = generateAccessToken(user);

  return { user, token };
}

/**
 * Giriş işlemi.
 * Döner: { user, token }
 */
async function login({ email, password }) {
  // 1. Validasyon
  const errors = validateLoginInput({ email, password });
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  // 2. Kullanıcıyı bul
  const [rows] = await pool.execute(
    'SELECT id, username, email, password_hash FROM users WHERE email = ?',
    [email.toLowerCase()]
  );

  // Güvenlik: kullanıcı bulunamasa da "şifre yanlış" mesajı ver (kullanıcı numaralandırma saldırısı önlemi)
  if (rows.length === 0) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  const user = rows[0];

  // 3. Şifre doğrulama
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  const token = generateAccessToken(user);

  return {
    user:  { id: user.id, username: user.username, email: user.email },
    token,
  };
}

/**
 * Şifre sıfırlama isteği — token üretir ve e-posta gönderir.
 */
async function forgotPassword(email) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const err = new Error('Please enter a valid email address.');
    err.status = 400;
    throw err;
  }

  const [rows] = await pool.execute(
    'SELECT id FROM users WHERE email = ?',
    [email.toLowerCase()]
  );

  // Güvenlik: kullanıcı bulunamasa bile başarı mesajı dön
  // (e-posta varlığını dışarıya sızdırmamak için)
  if (rows.length === 0) return;

  // Token üret ve DB'ye kaydet
  const resetToken   = crypto.randomBytes(32).toString('hex');
  const expiresAt    = new Date(Date.now() + RESET_EXPIRES_MINUTES * 60 * 1000);

  await pool.execute(
    'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
    [resetToken, expiresAt, rows[0].id]
  );

  await sendResetEmail(email.toLowerCase(), resetToken);
}

/**
 * Token ile yeni şifre belirleme.
 */
async function resetPassword(token, newPassword) {
  if (!token || !newPassword) {
    const err = new Error('Token and new password are required.');
    err.status = 400;
    throw err;
  }

  if (newPassword.length < 8) {
    const err = new Error('Password must be at least 8 characters long.');
    err.status = 400;
    throw err;
  }

  // Token geçerli ve süresi dolmamış mı?
  const [rows] = await pool.execute(
    `SELECT id FROM users
     WHERE reset_token = ?
       AND reset_token_expires > NOW()`,
    [token]
  );

  if (rows.length === 0) {
    const err = new Error('Reset link is invalid or has expired.');
    err.status = 400;
    throw err;
  }

  const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  // Yeni şifreyi kaydet, token'ı temizle
  await pool.execute(
    `UPDATE users
     SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL
     WHERE id = ?`,
    [password_hash, rows[0].id]
  );
}

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  validateRegisterInput,   // unit test için dışa aç
  validateLoginInput,
};