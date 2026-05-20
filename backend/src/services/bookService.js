const { pool } = require('../config/db');

// ── Yardımcı: izin doğrulama ──────────────────────────────────────────────────
// Kitabın gerçekten bu kullanıcıya ait olup olmadığını kontrol eder.
// Controller'ların her birinde tekrar yazmamak için merkezi tutuyoruz.
async function assertOwnership(bookId, userId) {
  const [rows] = await pool.execute(
    'SELECT id FROM books WHERE id = ? AND user_id = ?',
    [bookId, userId]
  );
  if (rows.length === 0) {
    const err = new Error('Book not found or you do not have permission to access it.');
    err.status = 404;
    throw err;
  }
}

// ── Validasyon ────────────────────────────────────────────────────────────────
function validateBookInput({ title, author, genre, publication_year, read_status }) {
  const errors = [];

  if (!title || title.trim().length < 1)
    errors.push('Book title is required.');
  if (title && title.trim().length > 255)
    errors.push('Title cannot exceed 255 characters.');

  if (!author || author.trim().length < 1)
    errors.push('Author name is required.');
  if (author && author.trim().length > 150)
    errors.push('Author name cannot exceed 150 characters.');

  if (!genre || genre.trim().length < 1)
    errors.push('Genre is required.');
  if (genre && genre.trim().length > 80)
    errors.push('Genre cannot exceed 80 characters.');

  const year = Number(publication_year);
  if (!publication_year)
    errors.push('Publication year is required.');
  else if (!Number.isInteger(year) || year < 1000 || year > new Date().getFullYear())
    errors.push(`Publication year must be between 1000 and ${new Date().getFullYear()}.`);

  if (read_status !== undefined && !['read', 'unread'].includes(read_status))
    errors.push('Read status must be either "read" or "unread".');

  return errors; // boş dizi → geçerli
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

/**
 * Kullanıcıya ait tüm kitapları getirir.
 * İsteğe bağlı filtreler: genre, read_status
 */
async function getAllBooks(userId, filters = {}) {
  let query = 'SELECT * FROM books WHERE user_id = ?';
  const params = [userId];

  if (filters.genre) {
    query += ' AND genre = ?';
    params.push(filters.genre);
  }
  if (filters.read_status) {
    query += ' AND read_status = ?';
    params.push(filters.read_status);
  }

  query += ' ORDER BY created_at DESC';

  const [rows] = await pool.execute(query, params);
  return rows;
}

/**
 * Tek kitap getirir (sahiplik kontrolü dahil).
 */
async function getBookById(bookId, userId) {
  await assertOwnership(bookId, userId);

  const [rows] = await pool.execute(
    'SELECT * FROM books WHERE id = ?',
    [bookId]
  );
  return rows[0];
}

/**
 * Yeni kitap oluşturur.
 */
async function createBook(userId, data) {
  const errors = validateBookInput(data);
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const { title, author, genre, publication_year, read_status = 'unread' } = data;

  const [result] = await pool.execute(
    `INSERT INTO books (user_id, title, author, genre, publication_year, read_status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, title.trim(), author.trim(), genre.trim(), Number(publication_year), read_status]
  );

  return getBookById(result.insertId, userId);
}

/**
 * Kitap günceller (sahiplik kontrolü dahil).
 * Sadece gönderilen alanları günceller (partial update).
 */
async function updateBook(bookId, userId, data) {
  await assertOwnership(bookId, userId);

  const errors = validateBookInput(data);
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const { title, author, genre, publication_year, read_status } = data;

  await pool.execute(
    `UPDATE books
     SET title = ?, author = ?, genre = ?, publication_year = ?, read_status = ?
     WHERE id = ? AND user_id = ?`,
    [
      title.trim(),
      author.trim(),
      genre.trim(),
      Number(publication_year),
      read_status,
      bookId,
      userId,
    ]
  );

  return getBookById(bookId, userId);
}

/**
 * Kitap siler (sahiplik kontrolü dahil).
 */
async function deleteBook(bookId, userId) {
  await assertOwnership(bookId, userId);

  await pool.execute(
    'DELETE FROM books WHERE id = ? AND user_id = ?',
    [bookId, userId]
  );

  return { message: 'Book deleted successfully.' };
}

module.exports = {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  validateBookInput,   // unit test için dışa aç
};