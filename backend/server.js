const app                   = require('./src/app');
const { testConnection }    = require('./src/config/db');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  await testConnection();   // önce DB bağlantısını doğrula

  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
    console.log(`[Swagger] http://localhost:${PORT}/api-docs`);
  });
}

startServer();