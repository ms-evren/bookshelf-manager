// DB modülünü mock'la — gerçek MySQL bağlantısı açılmaz
jest.mock('../src/config/db', () => ({
  pool: {
    execute: jest.fn(),
  },
}));

const { pool }          = require('../src/config/db');
const bookService       = require('../src/services/bookService');

// Her testten önce mock çağrı geçmişini temizle
beforeEach(() => jest.clearAllMocks());

// ── validateBookInput ─────────────────────────────────────────────────────────
describe('validateBookInput()', () => {

  const validData = {
    title:            'Crime and Punishment',
    author:           'Fyodor Dostoyevski',
    genre:            'Classic',
    publication_year: 1866,
    read_status:      'read',
  };

  test('valid data → error array should be empty', () => {
    const errors = bookService.validateBookInput(validData);
    expect(errors).toHaveLength(0);
  });

  test('missing title → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, title: '' });
    expect(errors.some(e => e.includes('title'))).toBe(true);
  });

  test('missing title → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, author: '' });
    expect(errors.some(e => e.includes('Author'))).toBe(true);
  });

  test('missing genre → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, genre: '' });
    expect(errors.some(e => e.includes('Genre'))).toBe(true);
  });

  test('invalid publication year → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, publication_year: 999 });
    expect(errors.some(e => e.includes('year'))).toBe(true);
  });

  test('future publication year → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, publication_year: 9999 });
    expect(errors.some(e => e.includes('year'))).toBe(true);
  });

  test('invalid read_status → should return error', () => {
    const errors = bookService.validateBookInput({ ...validData, read_status: 'maybe' });
    expect(errors.some(e => e.includes('read'))).toBe(true);
  });

  test('read_status omitted → should be valid (optional field)', () => {
    const { read_status, ...rest } = validData;
    const errors = bookService.validateBookInput(rest);
    expect(errors).toHaveLength(0);
  });
});

// ── getAllBooks ───────────────────────────────────────────────────────────────
describe('getAllBooks()', () => {

  test('should return user books', async () => {
    const mockBooks = [
      { id: 1, user_id: 42, title: 'Crime and Punishment', author: 'Dostoyevsky' },
      { id: 2, user_id: 42, title: '1984',         author: 'Orwell'      },
    ];
    pool.execute.mockResolvedValueOnce([mockBooks]);

    const result = await bookService.getAllBooks(42);

    expect(pool.execute).toHaveBeenCalledTimes(1);
    expect(result).toHaveLength(2);
    expect(result[0].title).toBe('Crime and Punishment');
  });

  test('genre filter should be added to SQL query', async () => {
    pool.execute.mockResolvedValueOnce([[]]);

    await bookService.getAllBooks(42, { genre: 'Classic' });

    const [query, params] = pool.execute.mock.calls[0];
    expect(query).toContain('genre');
    expect(params).toContain('Classic');
  });

  test('read_status filter should be added to SQL query', async () => {
    pool.execute.mockResolvedValueOnce([[]]);

    await bookService.getAllBooks(42, { read_status: 'unread' });

    const [query, params] = pool.execute.mock.calls[0];
    expect(query).toContain('read_status');
    expect(params).toContain('unread');
  });
});

// ── createBook ────────────────────────────────────────────────────────────────
describe('createBook()', () => {

  const validData = {
    title:            '1984',
    author:           'George Orwell',
    genre:            'Dystopia',
    publication_year: 1949,
    read_status:      'unread',
  };

  test('should create a book with valid data', async () => {
    // INSERT sorgusu
    pool.execute.mockResolvedValueOnce([{ insertId: 7 }]);
    // assertOwnership için SELECT
    pool.execute.mockResolvedValueOnce([[{ id: 7 }]]);
    // getBookById için SELECT
    pool.execute.mockResolvedValueOnce([[{ id: 7, ...validData, user_id: 1 }]]);

    const book = await bookService.createBook(1, validData);

    expect(pool.execute).toHaveBeenCalledTimes(3);
    expect(book.id).toBe(7);
  });

  test('missing field → should throw 400 error', async () => {
    await expect(
      bookService.createBook(1, { ...validData, title: '' })
    ).rejects.toMatchObject({ status: 400 });
  });
});

// ── deleteBook ────────────────────────────────────────────────────────────────
describe('deleteBook()', () => {

  test('should delete book if ownership is valid', async () => {
    // assertOwnership SELECT
    pool.execute.mockResolvedValueOnce([[{ id: 3 }]]);
    // DELETE
    pool.execute.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const result = await bookService.deleteBook(3, 1);

    expect(pool.execute).toHaveBeenCalledTimes(2);
    expect(result.message).toContain('deleted');
  });

  test('if book belongs to another user → should throw 404', async () => {
    // assertOwnership — boş dizi → sahiplik yok
    pool.execute.mockResolvedValueOnce([[]]);

    await expect(
      bookService.deleteBook(3, 99)
    ).rejects.toMatchObject({ status: 404 });
  });
});