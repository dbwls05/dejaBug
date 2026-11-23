// 환경 변수(.env)를 읽어서 하나의 객체로 내보내는 파일.
// 다른 파일에서는 process.env 대신 이 객체(env)를 가져다 쓴다.
import dotenv from 'dotenv';

dotenv.config({ quiet: true }); // server/.env 파일 내용을 process.env 에 올린다

// 반드시 있어야 하는 값들. 하나라도 없으면 서버를 시작하지 않는다.
const required = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CLIENT_ORIGIN',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(
    `.env 에 필수 값이 없습니다: ${missing.join(', ')}\n` +
      'server/.env.example 을 server/.env 로 복사한 뒤 값을 채워주세요.'
  );
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
  },
  clientOrigin: process.env.CLIENT_ORIGIN,
};
