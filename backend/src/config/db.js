const mysql = require('mysql2/promise');
require('dotenv').config();

// Connection pool — her istekte yeni bağlantı açmak yerine
// havuzdan mevcut bağlantı alınır. Performans ve kaynak yönetimi için kritik.
const pool = mysql.createPool({
  host:               process.env.DB_HOST,
  port:               process.env.DB_PORT     || 3306,
  user:               process.env.DB_USER,
  password:           process.env.DB_PASSWORD,
  database:           process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit:    10,    // aynı anda max 10 bağlantı
  queueLimit:         0,     // sınırsız kuyruk
  timezone:           '+00:00',
});

// Uygulama açılırken bağlantıyı test et
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('[DB] MySQL connection successful.');
    connection.release();
  } catch (err) {
    console.error('[DB] MySQL connection error:', err.message);
    process.exit(1); // bağlantı yoksa uygulamayı başlatma
  }
}

module.exports = { pool, testConnection };