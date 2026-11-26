# DejaBug

개발 중 만난 에러의 원인과 해결 방법을 기록·검색·집계하는 개발 기록 노트 웹앱입니다.
에러 기록뿐 아니라 자주 쓰는 명령어/팁도 같은 곳에 남겨 둘 수 있습니다.

## 기술 스택

- 클라이언트: 순수 HTML/CSS/JS (빌드 도구 없음, ES 모듈만 사용). 코드 하이라이트는 highlight.js, 마크다운 렌더링은 marked + DOMPurify (전부 CDN)
- 서버: Node.js, Express (ES Module)
- 데이터베이스: MySQL 8 (ORM 없이 mysql2로 직접 SQL 작성)
- 인증: bcryptjs, jsonwebtoken

## 폴더 구조

```
dejabug/
├─ client/                 정적 HTML/CSS/JS 프론트엔드 (빌드 없음)
│  ├─ index.html           홈 (기록 목록 + 검색/필터)
│  ├─ login.html           로그인 / 회원가입
│  ├─ stats.html           통계 (로그인 필요)
│  ├─ records/
│  │  ├─ new.html          새 기록 작성
│  │  ├─ detail.html       기록 상세
│  │  └─ edit.html         기록 수정
│  ├─ css/style.css        디자인 토큰 + 전체 스타일
│  └─ js/
│     ├─ api.js            fetch 래퍼 (요청 공통 처리)
│     ├─ auth.js           로그인 상태(token) localStorage 관리
│     ├─ config.js         API 주소 설정
│     ├─ navbar.js         공용 상단 메뉴
│     ├─ projects.js       프로젝트 목록 조회/생성 (게스트·서버 공통 인터페이스)
│     ├─ guestStore.js     게스트(비로그인) 모드 localStorage 저장소
│     ├─ login.js / home.js / stats.js
│     └─ record-new.js / record-detail.js / record-edit.js
└─ server/                 Express 백엔드 + schema.sql
   └─ src/
      ├─ routes/           auth, records, projects, stats
      ├─ controllers/      요청 처리
      ├─ services/         DB 쿼리 + 비즈니스 로직
      ├─ middleware/       인증(auth), 공통 에러 핸들러
      └─ db/pool.js        MySQL 커넥션 풀
```

## 주요 기능

- **회원가입/로그인** — JWT 기반. 로그인 없이도 "게스트 모드"로 기록을 이 브라우저(localStorage)에만 작성할 수 있고, 로그인하면 자동으로 계정(서버 DB)으로 옮겨진다(프로젝트 포함, 이름 기준 중복 없이 병합).
- **에러 기록 / 명령어·팁 노트** — 기록 하나를 "🐞 에러 기록" 또는 "📝 명령어·팁" 중 하나로 작성. 에러 기록은 제목·에러 메시지·원인·해결 방법·해결 여부를, 노트는 제목·내용만 받는다. 공통으로 코드 조각, 참고 링크를 남길 수 있다.
- **프로젝트별 분류** — 기록을 프로젝트(폴더 개념)에 선택적으로 묶어서 관리. 작성 중에 새 프로젝트를 바로 만들 수 있고, 홈에서 프로젝트별로 필터링해서 모아볼 수 있다.
- **태그 / 기술 스택** — 태그와 기술 스택을 별도로 관리해서 "어떤 기술에서 에러가 많이 나는지"를 따로 집계할 수 있다.
- **검색과 필터** — 키워드, 태그, 기술 스택, 프로젝트, 유형(에러/노트), 해결 여부로 홈 화면에서 조합 필터링.
- **비슷한 에러 추천** — 새 기록 작성 중 제목/에러 메시지를 입력하면, 단어 겹침 기준으로 비슷한 과거 기록을 찾아 보여준다.
- **"또 만났다" 기록 + 통계** — 같은 에러를 다시 만났을 때 횟수를 남기고, 통계 화면에서 태그별/월별 기록 수와 자주 다시 만난 에러 TOP 5를 확인.
- **마크다운 표시 + 코드 하이라이트** — 원인/해결 방법은 마크다운으로 렌더링(DOMPurify로 정제), 코드 조각은 문법 강조.
- **기록 내보내기** — 기록 하나를 마크다운(.md) 파일로 다운로드.
- **커뮤니티 (공개 범위)** — 기록마다 `나만보기`(기본) / `전체공개`를 고른다. 홈에서는 내 기록과 다른 사용자의 전체공개 기록을 함께 보고 검색할 수 있고, 게스트도 전체공개 기록을 볼 수 있다. 다른 사용자의 비공개 기록은 목록·검색·URL 직접 접근 모두 404.
- **내 기록** — 내가 작성한 기록만 해결 여부/공개 범위/프로젝트/태그/기술 스택으로 모아 보는 페이지.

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

이미 만든 적이 있는 DB라면 `schema.sql`을 다시 실행해도 안전합니다 (새로 추가된 컬럼/테이블만 적용되고, 이미 있는 건 에러가 나는데 무시해도 됩니다).

### 2. 서버

```powershell
cd server
Copy-Item .env.example .env   # 만든 뒤 .env 를 열어 값을 채운다 (CLIENT_ORIGIN은 클라이언트를 띄우는 주소와 똑같이 맞춰야 한다)
npm install
npm run dev
```

### 3. 클라이언트

`client/`는 빌드 도구가 필요 없는 순수 HTML/CSS/JS라 `npm install` 없이 바로 정적 파일로 띄우면 됩니다. 예: VS Code의 Live Server 확장으로 `client/login.html`을 열기.

Live Server 기본 주소(`http://127.0.0.1:5500`)를 기준으로 `server/.env`의 `CLIENT_ORIGIN`을 맞춰 뒀습니다. 다른 주소/포트로 띄운다면 서버의 CORS 설정(`CLIENT_ORIGIN`)도 그 주소로 바꿔야 API 호출이 됩니다.

## API 목록

응답 형식은 항상 `{ message, data }`. 로그인 필요 API는 `Authorization: Bearer 토큰` 헤더가 필요하다.

| 메서드 | 경로 | 설명 | 로그인 |
| --- | --- | --- | --- |
| GET | /api/health | 서버·DB 연결 확인 | |
| POST | /api/auth/register | 회원가입 | |
| POST | /api/auth/login | 로그인 (토큰 발급) | |
| GET | /api/records?q=&tag=&tech=&project=&type=&resolved= | 홈 피드: 내 기록 + 다른 사용자의 전체공개 기록 (게스트는 전체공개만) | 선택 |
| GET | /api/records/mine?...&visibility= | 내 기록만 (공개/비공개 모두) | O |
| POST | /api/records | 기록 생성 (프로젝트/태그/기술스택/공개 여부 포함) | O |
| GET | /api/records/similar?q=&exclude= | 제목/에러 메시지와 비슷한 과거 기록 추천 | O |
| GET | /api/records/:id | 기록 상세 (본인 기록 또는 전체공개 기록만, 그 외 404) | 선택 |
| PUT | /api/records/:id | 기록 수정 | O |
| DELETE | /api/records/:id | 기록 삭제 | O |
| POST | /api/records/:id/encounters | "또 만났다" 기록 | O |
| GET | /api/projects | 내 프로젝트 목록 | O |
| POST | /api/projects | 프로젝트 생성 | O |
| GET | /api/stats | 태그별·월별·TOP5 통계 | O |

쿼리 파라미터 설명:
- `q`: 제목/에러 메시지/원인/해결 방법/프로젝트명/태그/기술 스택 키워드 검색
- `visibility`: `public`(전체공개) 또는 `private`(나만보기) — `/mine` 에서만
- `tag`, `tech`: 태그/기술 스택 이름으로 정확히 일치하는 기록만
- `project`: 프로젝트 id (`none`이면 미분류 기록만)
- `type`: `error` 또는 `note`
- `resolved`: `true` 또는 `false`
