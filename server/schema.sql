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

-- 프로젝트 (사용자별, 기록을 분류하는 용도. 기록은 프로젝트 없이도 작성할 수 있다)
CREATE TABLE IF NOT EXISTS projects (
  project_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  name       VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, name),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 에러 기록
CREATE TABLE IF NOT EXISTS records (
  record_id     INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  project_id    INT NULL,                        -- 어떤 프로젝트 소속인지 (없으면 미분류)
  record_type    ENUM('error', 'note') NOT NULL DEFAULT 'error', -- 에러 기록인지 명령어/팁 노트인지
  title          VARCHAR(200) NOT NULL,
  error_message  TEXT,
  cause          TEXT,
  solution       TEXT,
  code_snippet   TEXT,                            -- 참고용 코드 조각
  reference_link VARCHAR(500),                     -- 참고한 문서/이슈 링크
  is_resolved    BOOLEAN NOT NULL DEFAULT FALSE,
  is_public      BOOLEAN NOT NULL DEFAULT FALSE,  -- TRUE: 전체공개(다른 사용자/게스트도 열람), FALSE: 나만보기
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE SET NULL -- 프로젝트를 지워도 기록은 남고 미분류로 빠진다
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

-- 기술 스택 (사용자별). 태그와 별도로 관리해서 "어떤 기술에서 에러가 많이 나는지" 를 따로 집계할 수 있다
CREATE TABLE IF NOT EXISTS tech_stacks (
  tech_stack_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  name          VARCHAR(50) NOT NULL,
  UNIQUE (user_id, name),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 기록 <-> 기술 스택 다대다 연결
CREATE TABLE IF NOT EXISTS record_tech_stacks (
  record_id     INT NOT NULL,
  tech_stack_id INT NOT NULL,
  PRIMARY KEY (record_id, tech_stack_id),
  FOREIGN KEY (record_id)     REFERENCES records(record_id)         ON DELETE CASCADE,
  FOREIGN KEY (tech_stack_id) REFERENCES tech_stacks(tech_stack_id) ON DELETE CASCADE
);

-- "다시 만났다" 기록. 횟수는 컬럼으로 저장하지 않고 COUNT 로 구한다 (계산 값 중복 저장 방지)
CREATE TABLE IF NOT EXISTS encounters (
  encounter_id   INT AUTO_INCREMENT PRIMARY KEY,
  record_id      INT NOT NULL,
  encountered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  memo           VARCHAR(255),
  FOREIGN KEY (record_id) REFERENCES records(record_id) ON DELETE CASCADE
);

-- 마이그레이션: is_public 이 생기기 전에 만든 DB 에도 컬럼을 추가한다.
-- MySQL 은 ADD COLUMN IF NOT EXISTS 를 지원하지 않아서, 컬럼이 없을 때만 ALTER 를 실행하도록 직접 확인한다.
-- 이미 있으면 아무 일도 하지 않고, 기존 기록은 DEFAULT FALSE 로 전부 "나만보기"가 된다.
SET @has_is_public := (SELECT COUNT(*) FROM information_schema.COLUMNS
                        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'records' AND COLUMN_NAME = 'is_public');
SET @migrate_sql := IF(@has_is_public = 0,
  'ALTER TABLE records ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT FALSE AFTER is_resolved',
  'SELECT 1');
PREPARE migrate_stmt FROM @migrate_sql;
EXECUTE migrate_stmt;
DEALLOCATE PREPARE migrate_stmt;
