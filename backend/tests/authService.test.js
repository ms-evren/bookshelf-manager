jest.mock('../src/config/db', () => ({
  pool: { execute: jest.fn() },
}));

// Nodemailer'ı mock'la — test sırasında gerçek e-posta gönderilmesin
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue(true),
  }),
}));

const { pool }    = require('../src/config/db');
const authService = require('../src/services/authService');

beforeEach(() => jest.clearAllMocks());

// ── validateRegisterInput ─────────────────────────────────────────────────────
describe('validateRegisterInput()', () => {

  const valid = { username: 'ahmet', email: 'ahmet@test.com', password: 'Password1' };

  test('valid input → no errors', () => {
    expect(authService.validateRegisterInput(valid)).toHaveLength(0);
  });

  test('short username → should return error', () => {
    const errors = authService.validateRegisterInput({ ...valid, username: 'ab' });
    expect(errors.some(e => e.includes('3 characters'))).toBe(true);
  });

  test('invalid email → should return error', () => {
    const errors = authService.validateRegisterInput({ ...valid, email: 'notanemail' });
    expect(errors.some(e => e.includes('email'))).toBe(true);
  });

  test('short password → should return error', () => {
    const errors = authService.validateRegisterInput({ ...valid, password: 'abc' });
    expect(errors.some(e => e.includes('8 characters'))).toBe(true);
  });

  test('password without uppercase letter → should return error', () => {
    const errors = authService.validateRegisterInput({ ...valid, password: 'password1' });
    expect(errors.some(e => e.includes('uppercase'))).toBe(true);
  });

  test('password without number → should return error', () => {
    const errors = authService.validateRegisterInput({ ...valid, password: 'Password' });
    expect(errors.some(e => e.includes('number'))).toBe(true);
  });
});

// ── validateLoginInput ────────────────────────────────────────────────────────
describe('validateLoginInput()', () => {

  test('valid input → no errors', () => {
    expect(authService.validateLoginInput({ email: 'x@x.com', password: '123' }))
      .toHaveLength(0);
  });

  test('missing email → should return error', () => {
    const errors = authService.validateLoginInput({ email: '', password: '123' });
    expect(errors.some(e => e.includes('email') || e.includes('Email'))).toBe(true);
  });

  test('missing password → should return error', () => {
    const errors = authService.validateLoginInput({ email: 'x@x.com', password: '' });
    expect(errors.some(e => e.includes('Password'))).toBe(true);
  });
});

// ── register ──────────────────────────────────────────────────────────────────
describe('register()', () => {

  const validUser = { username: 'ahmet', email: 'ahmet@test.com', password: 'Password1' };

  test('successful user registration → should return token', async () => {
    // Duplicate kontrolü — boş → kullanıcı yok
    pool.execute.mockResolvedValueOnce([[]]);
    // INSERT
    pool.execute.mockResolvedValueOnce([{ insertId: 1 }]);

    const result = await authService.register(validUser);

    expect(result).toHaveProperty('token');
    expect(result.user.email).toBe('ahmet@test.com');
  });

  test('existing email → should throw 409 error', async () => {
    // Duplicate kontrolü — dolu → zaten var
    pool.execute.mockResolvedValueOnce([[{ id: 1 }]]);

    await expect(
      authService.register(validUser)
    ).rejects.toMatchObject({ status: 409 });
  });

  test('missing fields → should throw 400 error', async () => {
    await expect(
      authService.register({ username: 'ab', email: 'bad', password: '123' })
    ).rejects.toMatchObject({ status: 400 });
  });
});

// ── login ─────────────────────────────────────────────────────────────────────
describe('login()', () => {

  test('invalid email → should throw 401 error', async () => {
    pool.execute.mockResolvedValueOnce([[]]); // kullanıcı bulunamadı

    await expect(
      authService.login({ email: 'missing@test.com', password: 'Password1' })
    ).rejects.toMatchObject({ status: 401 });
  });

  test('missing password → should throw 400 error', async () => {
    await expect(
      authService.login({ email: 'x@x.com', password: '' })
    ).rejects.toMatchObject({ status: 400 });
  });
});

// ── resetPassword ─────────────────────────────────────────────────────────────
describe('resetPassword()', () => {

  test('invalid token → should throw 400 error', async () => {
    pool.execute.mockResolvedValueOnce([[]]); // token bulunamadı

    await expect(
      authService.resetPassword('invalidtoken', 'NewPassword1')
    ).rejects.toMatchObject({ status: 400 });
  });

  test('short new password → should throw 400 error', async () => {
    await expect(
      authService.resetPassword('sometoken', 'short')
    ).rejects.toMatchObject({ status: 400 });
  });

  test('valid token → password should be updated', async () => {
    pool.execute
      .mockResolvedValueOnce([[{ id: 1 }]])  // token geçerli
      .mockResolvedValueOnce([{}]);           // UPDATE

    await expect(
      authService.resetPassword('validtoken', 'NewPassword1')
    ).resolves.toBeUndefined();

    expect(pool.execute).toHaveBeenCalledTimes(2);
  });
});