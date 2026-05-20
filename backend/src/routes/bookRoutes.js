const express        = require('express');
const bookController = require('../controllers/bookController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Tüm book route'ları JWT doğrulama gerektiriyor.
// authMiddleware burada bir kez tanımlanıyor; her route'a ayrı ayrı eklemek zorunda kalmıyoruz.
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Books
 *   description: Kitap yönetimi işlemleri
 */

/**
 * @swagger
 * /api/books:
 *   get:
 *     summary: Kullanıcıya ait tüm kitapları listeler
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: genre
 *         schema:
 *           type: string
 *         description: Türe göre filtrele
 *       - in: query
 *         name: read_status
 *         schema:
 *           type: string
 *           enum: [read, unread]
 *         description: Okuma durumuna göre filtrele
 *     responses:
 *       200:
 *         description: Kitap listesi başarıyla getirildi
 *       401:
 *         description: Yetkilendirme hatası
 */
router.get('/',    bookController.getAll);

/**
 * @swagger
 * /api/books/{id}:
 *   get:
 *     summary: Tek bir kitabı getirir
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Kitap bulundu
 *       404:
 *         description: Kitap bulunamadı
 */
router.get('/:id', bookController.getOne);

/**
 * @swagger
 * /api/books:
 *   post:
 *     summary: Yeni kitap ekler
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, author, genre, publication_year]
 *             properties:
 *               title:
 *                 type: string
 *               author:
 *                 type: string
 *               genre:
 *                 type: string
 *               publication_year:
 *                 type: integer
 *               read_status:
 *                 type: string
 *                 enum: [read, unread]
 *     responses:
 *       201:
 *         description: Kitap oluşturuldu
 *       400:
 *         description: Validasyon hatası
 */
router.post('/',   bookController.create);

/**
 * @swagger
 * /api/books/{id}:
 *   put:
 *     summary: Kitap bilgilerini günceller
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               author:
 *                 type: string
 *               genre:
 *                 type: string
 *               publication_year:
 *                 type: integer
 *               read_status:
 *                 type: string
 *                 enum: [read, unread]
 *     responses:
 *       200:
 *         description: Kitap güncellendi
 *       404:
 *         description: Kitap bulunamadı
 */
router.put('/:id', bookController.update);

/**
 * @swagger
 * /api/books/{id}:
 *   delete:
 *     summary: Kitabı siler
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Kitap silindi
 *       404:
 *         description: Kitap bulunamadı
 */
router.delete('/:id', bookController.remove);

module.exports = router;