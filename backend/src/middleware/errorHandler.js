// Express'in 4 parametreli middleware'i hata yakalayıcıdır.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status  = err.status  || 500;
  const message = err.message || 'An internal server error occurred.';

  // Geliştirme ortamında stack trace'i de göster
  const response = {
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  console.error(`[Error] ${status} — ${message}`);
  res.status(status).json(response);
}

module.exports = errorHandler;