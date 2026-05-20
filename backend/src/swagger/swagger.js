const swaggerJsdoc  = require('swagger-jsdoc');
const swaggerUi     = require('swagger-ui-express');
require('dotenv').config();

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title:       'Bookshelf Manager API',
      version:     '1.0.0',
      description: 'Personal Bookshelf Manager — REST API Documentation',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}`,
        description: 'Development server',
      },
    ],
    // Swagger UI'da "Authorize" butonunu etkinleştirir
    components: {
      securitySchemes: {
        bearerAuth: {
          type:         'http',
          scheme:       'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    // Tüm route'lara varsayılan olarak JWT zorunluluğu ekler.
    // Auth route'ları kendi bloklarında bu güvenliği geçersiz kılar.
    security: [{ bearerAuth: [] }],
  },
  // JSDoc yorumlarının okunacağı dosyalar
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerUi, swaggerSpec };