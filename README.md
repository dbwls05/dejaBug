# DejaBug

개발 중 만난 에러의 원인과 해결 방법을 기록·검색·집계하는 개발 기록 노트 웹앱입니다.
에러 기록뿐 아니라 자주 쓰는 명령어/팁도 같은 곳에 남겨 둘 수 있습니다.

## 기술 스택

- 클라이언트: 순수 HTML/CSS/JS (빌드 도구 없음, ES 모듈 사용). 코드 하이라이트는 highlight.js, 마크다운 렌더링은 marked + DOMPurify (전부 CDN)
- 서버: Node.js, Express (ES Module)
- 데이터베이스: MySQL 8 (ORM 없이 mysql2로 직접 SQL 작성)
- 인증: bcryptjs, jsonwebtoken

## 주요 기능

- **회원가입/로그인**: JWT 기반. 로그인 없이도 "게스트 모드"로 기록을 이 브라우저(localStorage)에 작성할 수 있고, 로그인하면 계정(서버 DB)으로 옮겨진다(프로젝트 포함, 이름 기준 중복 없이 병합).
- **에러 기록 / 명령어·팁 노트**: 기록마다 "🐞 에러 기록"과 "📝 명령어·팁" 중 하나를 고른다. 에러 기록은 제목·에러 메시지·원인·해결 방법·해결 여부를, 노트는 제목·내용을 받는다. 공통으로 코드 조각과 참고 링크를 남길 수 있다.
- **프로젝트별 분류**: 기록을 프로젝트(폴더 개념)에 선택적으로 묶는다. 작성 중에 새 프로젝트를 만들 수 있고, 홈에서 프로젝트별로 모아볼 수 있다.
- **태그 / 기술 스택**: 태그와 기술 스택을 별도로 관리한다.
- **검색과 필터**: 키워드, 태그, 기술 스택, 프로젝트, 유형(에러/노트), 해결 여부를 조합해 필터링한다.
- **비슷한 에러 추천**: 기록 작성 중 제목/에러 메시지를 입력하면, 단어 겹침 기준으로 비슷한 과거 기록을 보여준다.
- **"또 만났다" 기록 + 통계**: 같은 에러를 다시 만난 이력을 메모와 함께 남기고, 통계 화면에서 태그별·월별 기록 수와 자주 다시 만난 에러 TOP 5를 확인한다.
- **마크다운 표시 + 코드 하이라이트**: 원인/해결 방법은 마크다운으로 렌더링(DOMPurify로 정제)하고, 코드 조각은 문법을 강조한다.
- **기록 내보내기**: 기록 하나를 마크다운(.md) 파일로 내려받는다.
- **커뮤니티 (공개 범위)**: 기록마다 `나만보기`(기본) / `전체공개`를 고른다. 홈에서는 내 기록과 다른 사용자의 전체공개 기록을 함께 검색할 수 있고, 게스트도 전체공개 기록을 볼 수 있다. 다른 사용자의 비공개 기록은 목록·검색에 나오지 않고, URL로 직접 접근하면 404가 된다.
- **내 기록**: 내가 작성한 기록만 해결 여부/공개 범위/프로젝트/태그/기술 스택으로 모아 본다.
- **프로젝트 삭제 / 회원 탈퇴**: 내 기록 화면에서 한다. 프로젝트를 지우면 소속 기록은 미분류로 남고, 탈퇴하면 내 데이터가 모두 삭제된다(비밀번호 확인 필요).

## 폴더 구조

```
dejaBug/
├─ ERD.png                  ERD 이미지
├─ client/                  정적 HTML/CSS/JS 프론트엔드 (빌드 없음)
│  ├─ index.html            홈 (기록 목록 + 검색/필터)
│  ├─ login.html            로그인 / 회원가입
│  ├─ mine.html             내 기록 (로그인 필요)
│  ├─ stats.html            통계 (로그인 필요)
│  ├─ records/
│  │  ├─ new.html           새 기록 작성
│  │  ├─ detail.html        기록 상세
│  │  └─ edit.html          기록 수정
│  ├─ assets/               로고, 파비콘
│  ├─ css/style.css         디자인 토큰 + 전체 스타일
│  └─ js/
│     ├─ api.js             fetch 래퍼 (요청 공통 처리)
│     ├─ auth.js            로그인 상태(token) localStorage 관리
│     ├─ config.js          API 주소 설정
│     ├─ navbar.js          공용 상단 메뉴
│     ├─ projects.js        프로젝트 목록 조회/생성 (게스트·서버 공통 인터페이스)
│     ├─ guestStore.js      게스트(비로그인) 모드 localStorage 저장소
│     ├─ recordCard.js      기록 목록 카드 (홈·내 기록 공용)
│     ├─ recordForm.js      기록 입력 폼 처리 (작성·수정 공용)
│     ├─ login.js / home.js / stats.js
│     └─ record-new.js / record-detail.js / record-edit.js / record-mine.js
└─ server/                  Express 백엔드
   ├─ schema.sql            DB 스키마
   ├─ sample.sql            샘플 데이터
   ├─ .env.example          환경 변수 예시
   └─ src/
      ├─ server.js / app.js 서버 시작점 / Express 앱 구성
      ├─ config/env.js      환경 변수 읽기
      ├─ routes/            auth, records, projects, stats
      ├─ controllers/       요청 처리
      ├─ services/          DB 쿼리 + 비즈니스 로직
      ├─ middleware/        인증(auth), 공통 에러 핸들러
      └─ db/pool.js         MySQL 커넥션 풀
```

## ERD

![DejaBug ERD](ERD.png)

삭제 규칙: 사용자나 기록을 지우면 딸린 데이터도 함께 삭제된다(`ON DELETE CASCADE`). 프로젝트를 지우면 기록은 남고 `project_id`만 `NULL`(미분류)이 된다(`ON DELETE SET NULL`).

## 정규화 설명

- **제1정규형**: 모든 컬럼에 값을 하나씩만 저장한다. 한 기록에 여러 개가 붙는 태그와 기술 스택은 `"react,mysql"` 같은 문자열로 넣지 않고 별도 테이블로 나눴다. 반복해서 생기는 "다시 만남"도 `encounters`에 한 건당 한 행으로 저장한다.
- **제2정규형**: 복합 기본키를 쓰는 연결 테이블(`record_tags`, `record_tech_stacks`)에는 키 외의 컬럼이 없어 부분 함수 종속이 없다. 나머지 테이블은 기본키가 컬럼 하나다.
- **제3정규형**: 닉네임은 `users`에, 프로젝트 이름은 `projects`에, 태그·기술 스택 이름은 각 테이블에만 저장하고 다른 테이블은 id로 참조한다. 다시 만난 횟수는 컬럼으로 두지 않고 `COUNT`로 계산한다.
- **다대다 관계**: 기록과 태그, 기록과 기술 스택은 연결 테이블로 일대다 관계 두 개로 풀었다.
- **`records.user_id`**: 프로젝트가 있는 기록은 `project_id`로도 작성자를 알 수 있어, 이 경우만 보면 이행적 종속이 생긴다. 하지만 `project_id`는 `NULL`일 수 있어서 미분류 기록의 작성자를 알려면 `user_id`가 필요하다. 두 값이 어긋나지 않도록 서버가 저장 전에 본인 소유 프로젝트인지 확인한다.

## 실행 방법

필요한 것: Node.js, MySQL 8 (`mysql` 명령어를 쓸 수 있어야 한다)

### 1. 데이터베이스 만들기

PowerShell은 `<` 입력 리디렉션을 지원하지 않아서 `cmd /c`로 실행합니다.

```powershell
cd server
cmd /c "mysql -u root -p < schema.sql"
```

`schema.sql`은 여러 번 실행해도 안전합니다.

샘플 데이터가 필요하면 이어서 실행합니다. 테이블이 비어 있는 DB에 한 번만 실행하세요.

```powershell
cmd /c "mysql -u root -p < sample.sql"
```

샘플 계정: `sample1@example.com`, `sample2@example.com` (비밀번호는 둘 다 `sample1234`)

### 2. 서버

`server` 폴더에서 `.env` 파일을 만듭니다.

```powershell
Copy-Item .env.example .env
```

`.env`를 열어 `DB_PASSWORD`와 `JWT_SECRET`을 자신의 값으로 바꾼 뒤 실행합니다.

```powershell
npm install
```

```powershell
npm run dev
```

### 3. 클라이언트

`client/`는 빌드가 필요 없는 정적 파일입니다. VS Code의 Live Server 확장으로 `client/index.html`을 엽니다.

서버는 `server/.env`의 `CLIENT_ORIGIN`에 적힌 주소만 허용합니다(CORS). 기본값은 Live Server 주소인 `http://127.0.0.1:5500`이며, `localhost:5500`으로 접속하면 API 호출이 막힙니다. 다른 주소/포트로 띄우면 `CLIENT_ORIGIN`도 똑같이 바꿔 주세요. 서버 주소를 바꿨다면 `client/js/config.js`를 수정합니다.

## API 목록

응답 형식은 `{ message, data }`입니다. 로그인이 필요한 API는 `Authorization: Bearer 토큰` 헤더를 보내야 합니다.

| 메서드 | 경로 | 설명 | 로그인 |
| --- | --- | --- | --- |
| GET | /api/health | 서버·DB 연결 확인 | |
| POST | /api/auth/register | 회원가입 | |
| POST | /api/auth/login | 로그인 (토큰 발급) | |
| GET | /api/auth/me | 내 계정 정보 (이메일, 닉네임, 가입일) | O |
| DELETE | /api/auth/me | 회원 탈퇴 (본문에 password) | O |
| GET | /api/records?q=&tag=&tech=&project=&type=&resolved= | 홈 피드: 내 기록 + 다른 사용자의 전체공개 기록 (게스트는 전체공개만) | 선택 |
| GET | /api/records/mine?...&visibility= | 내 기록만 (공개/비공개 모두) | O |
| POST | /api/records | 기록 생성 (프로젝트/태그/기술 스택/공개 여부 포함) | O |
| GET | /api/records/similar?q=&exclude= | 제목/에러 메시지가 비슷한 내 과거 기록 추천 | O |
| GET | /api/records/:id | 기록 상세 (본인 기록 또는 전체공개 기록, 그 외 404) | 선택 |
| PUT | /api/records/:id | 기록 수정 | O |
| DELETE | /api/records/:id | 기록 삭제 | O |
| POST | /api/records/:id/encounters | "또 만났다" 기록 | O |
| GET | /api/projects | 내 프로젝트 목록 | O |
| POST | /api/projects | 프로젝트 생성 | O |
| DELETE | /api/projects/:id | 프로젝트 삭제 (소속 기록은 미분류) | O |
| GET | /api/stats | 태그별·월별·TOP 5 통계 | O |

쿼리 파라미터:

- `q`: 제목/에러 메시지/원인/해결 방법/프로젝트명/태그/기술 스택 키워드 검색
- `visibility`: `public`(전체공개) 또는 `private`(나만보기). `/mine`에서만 사용
- `tag`, `tech`: 태그/기술 스택 이름이 정확히 일치하는 기록만
- `project`: 프로젝트 id (`none`이면 미분류 기록만)
- `type`: `error` 또는 `note`
- `resolved`: `true` 또는 `false`
