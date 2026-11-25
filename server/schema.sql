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
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE SET NULL -- 프로젝트를 지워도 기록은 남고 미분류로 빠진다
);

-- 이 schema.sql 을 처음 실행한 뒤 project_id 기능이 추가된 경우에만 필요.
-- records 테이블에 이미 project_id 컬럼이 있다면 아래 줄은 에러가 나는데, 무시해도 된다.
ALTER TABLE records
  ADD COLUMN project_id INT NULL AFTER user_id,
  ADD FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE SET NULL;

-- 이 schema.sql 을 처음 실행한 뒤 code_snippet/reference_link 기능이 추가된 경우에만 필요.
-- records 테이블에 이미 두 컬럼이 있다면 아래 줄은 에러가 나는데, 무시해도 된다.
ALTER TABLE records
  ADD COLUMN code_snippet TEXT NULL AFTER solution,
  ADD COLUMN reference_link VARCHAR(500) NULL AFTER code_snippet;

-- 이 schema.sql 을 처음 실행한 뒤 record_type(명령어/팁 노트) 기능이 추가된 경우에만 필요.
-- records 테이블에 이미 record_type 컬럼이 있다면 아래 줄은 에러가 나는데, 무시해도 된다.
ALTER TABLE records
  ADD COLUMN record_type ENUM('error', 'note') NOT NULL DEFAULT 'error' AFTER project_id;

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
