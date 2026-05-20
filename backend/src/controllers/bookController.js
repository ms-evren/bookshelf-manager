const bookService = require('../services/bookService');

/**
 * GET /api/books
 * Query params: ?genre=roman&read_status=unread
 */
async function getAll(req, res, next) {
  try {
    const { genre, read_status } = req.query;
    const books = await bookService.getAllBooks(req.user.id, { genre, read_status });

    res.status(200).json({ success: true, count: books.length, data: books });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/books/:id
 */
async function getOne(req, res, next) {
  try {
    const book = await bookService.getBookById(
      Number(req.params.id),
      req.user.id
    );
    res.status(200).json({ success: true, data: book });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/books
 */
async function create(req, res, next) {
  try {
    const book = await bookService.createBook(req.user.id, req.body);
    res.status(201).json({ success: true, data: book });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/books/:id
 */
async function update(req, res, next) {
  try {
    const book = await bookService.updateBook(
      Number(req.params.id),
      req.user.id,
      req.body
    );
    res.status(200).json({ success: true, data: book });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/books/:id
 */
async function remove(req, res, next) {
  try {
    const result = await bookService.deleteBook(
      Number(req.params.id),
      req.user.id
    );
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getOne, create, update, remove };