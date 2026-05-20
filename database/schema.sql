-- ============================================================
--  Personal Bookshelf Manager — Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS bookshelf_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bookshelf_db;

-- ------------------------------------------------------------
--  USERS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                   INT          NOT NULL AUTO_INCREMENT,
  username             VARCHAR(50)  NOT NULL UNIQUE,
  email                VARCHAR(100) NOT NULL UNIQUE,
  password_hash        VARCHAR(255) NOT NULL,
  reset_token          VARCHAR(255)     NULL DEFAULT NULL,
  reset_token_expires  DATETIME         NULL DEFAULT NULL,
  created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_email       (email),
  INDEX idx_reset_token (reset_token)
);

-- ------------------------------------------------------------
--  BOOKS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS books (
  id               INT          NOT NULL AUTO_INCREMENT,
  user_id          INT          NOT NULL,
  title            VARCHAR(255) NOT NULL,
  author           VARCHAR(150) NOT NULL,
  genre            VARCHAR(80)  NOT NULL,
  publication_year SMALLINT     NOT NULL,
  read_status      ENUM('read', 'unread') NOT NULL DEFAULT 'unread',
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_books_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  INDEX idx_user_id    (user_id),
  INDEX idx_genre      (genre),
  INDEX idx_read_status(read_status)
);