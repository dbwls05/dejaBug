# DejaBug

개발 중 만난 에러의 원인과 해결 방법을 기록·검색·집계하는 개발 기록 노트 웹앱입니다.

## 기술 스택

- 클라이언트: React (JavaScript), Vite, react-router-dom
- 서버: Node.js, Express (ES Module)
- 데이터베이스: MySQL 8 (ORM 없이 mysql2로 직접 SQL 작성)
- 인증: bcryptjs, jsonwebtoken

## 폴더 구조

```
dejabug/
├─ client/   React 프론트엔드
└─ server/   Express 백엔드 + schema.sql
```

## ERD

(추후 작성)

## 정규화 설명

(추후 작성)

## 실행 방법

### 1. 데이터베이스 만들기

```powershell
cd server
mysql -u root -p < schema.sql
```

### 2. 서버

```powershell
cd server
Copy-Item .env.example .env   # 만든 뒤 .env 를 열어 값을 채운다
npm install
npm run dev
```

### 3. 클라이언트

```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```

## API 목록

응답 형식은 항상 `{ message, data }`. 로그인 필요 API는 `Authorization: Bearer 토큰` 헤더가 필요하다.

| 메서드 | 경로 | 설명 | 로그인 |
| --- | --- | --- | --- |
| GET | /api/health | 서버·DB 연결 확인 | |
| POST | /api/auth/register | 회원가입 | |
| POST | /api/auth/login | 로그인 (토큰 발급) | |
| GET | /api/records?q=&tag= | 내 기록 목록 + 검색 | O |
| POST | /api/records | 기록 생성 (태그 포함) | O |
| GET | /api/records/:id | 기록 상세 | O |
| PUT | /api/records/:id | 기록 수정 | O |
| DELETE | /api/records/:id | 기록 삭제 | O |
| POST | /api/records/:id/encounters | "또 만났다" 기록 | O |
| GET | /api/stats | 태그별·월별·TOP5 통계 | O |
