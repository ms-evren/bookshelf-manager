# 📚 Personal Bookshelf Manager

A personal bookshelf management system built with JWT authentication, developed for the System Analysis and Design course.

## Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **Frontend:** Vanilla JavaScript (SPA), HTML5, CSS3
- **Auth:** JWT (JSON Web Token), bcrypt
- **Documentation:** Swagger / OpenAPI 3.0
- **Testing:** Jest

---

## Setup

### Prerequisites

- Node.js v18+
- MySQL 8.0+

### 1. Clone the repository

```bash
git clone https://github.com/ms-evren/bookshelf-manager.git
cd bookshelf-manager
```

### 2. Install dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Update the `.env` file with your own credentials:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=bookshelf_db
JWT_SECRET=your_secret_key
MAIL_USER=email@gmail.com
MAIL_PASS=your_gmail_app_password
```

### 4. Create the database

```bash
mysql -u root -p < ../database/schema.sql
```

### 5. Start the application

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

The application runs at `http://localhost:3000`.  
Swagger UI is available at `http://localhost:3000/api-docs`

---

## API Endpoints

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register a new user | — |
| POST | `/api/auth/login` | User login | — |
| POST | `/api/auth/forgot-password` | Send password reset email | — |
| POST | `/api/auth/reset-password` | Set new password | — |

### Books

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/books` | List all books (`?genre=&read_status=`) | ✅ JWT |
| GET | `/api/books/:id` | Get a single book | ✅ JWT |
| POST | `/api/books` | Add a new book | ✅ JWT |
| PUT | `/api/books/:id` | Update a book | ✅ JWT |
| DELETE | `/api/books/:id` | Delete a book | ✅ JWT |

---

## Testing

```bash
# Run all tests
npm test

# Generate coverage report
npm run test:coverage
```

---

## Project Structure

```
bookshelf-manager/
├── backend/
│   ├── src/
│   │   ├── config/         # Database connection
│   │   ├── controllers/    # HTTP layer
│   │   ├── services/       # Business logic (unit testable)
│   │   ├── routes/         # Routing + Swagger JSDoc
│   │   ├── middleware/     # Auth, error handling
│   │   └── swagger/        # OpenAPI configuration
│   ├── tests/              # Jest unit tests
│   └── server.js
├── frontend/
│   ├── index.html          # SPA — all views in a single file
│   ├── css/style.css
│   └── js/
│       ├── api.js          # fetch wrapper
│       ├── auth.js         # token management
│       ├── ui.js           # DOM rendering
│       └── app.js          # event handling
└── database/schema.sql
```

---

## Security Notes

- Passwords are hashed using `bcrypt` (12 salt rounds).
- JWT tokens are stored in `localStorage` and sent with every request via the `Authorization: Bearer` header.
- Users can only access their own books — ownership is enforced through the `assertOwnership` helper.
- Password reset tokens are single-use and time-limited (default: 30 minutes).
- Login and forgot-password responses are intentionally vague to prevent user enumeration attacks.