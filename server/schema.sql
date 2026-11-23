-- 데이터베이스 스키마 파일 (제3정규형).
-- 실행: mysql -u root -p < schema.sql   (여러 번 실행해도 안전하다)
CREATE DATABASE IF NOT EXISTS dejabug CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dejabug;

-- 회원
CREATE TABLE IF NOT EXISTS users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,          -- bcrypt 해시 (원문 비밀번호는 저장하지 않는다)
  nickname      VARCHAR(50)  NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 에러 기록
CREATE TABLE IF NOT EXISTS records (
  record_id     INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  title         VARCHAR(200) NOT NULL,
  error_message TEXT,
  cause         TEXT,
  solution      TEXT,
  is_resolved   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 태그 (사용자별)
CREATE TABLE IF NOT EXISTS tags (
  tag_id  INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name    VARCHAR(50) NOT NULL,
  UNIQUE (user_id, name),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 기록 <-> 태그 다대다 연결
CREATE TABLE IF NOT EXISTS record_tags (
  record_id INT NOT NULL,
  tag_id    INT NOT NULL,
  PRIMARY KEY (record_id, tag_id),
  FOREIGN KEY (record_id) REFERENCES records(record_id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id)    REFERENCES tags(tag_id)       ON DELETE CASCADE
);

-- "다시 만났다" 기록. 횟수는 컬럼으로 저장하지 않고 COUNT 로 구한다 (계산 값 중복 저장 방지)
CREATE TABLE IF NOT EXISTS encounters (
  encounter_id   INT AUTO_INCREMENT PRIMARY KEY,
  record_id      INT NOT NULL,
  encountered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  memo           VARCHAR(255),
  FOREIGN KEY (record_id) REFERENCES records(record_id) ON DELETE CASCADE
);
