import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // NFR-03: 토큰 처리(auth.ts)가 localStorage·window 이벤트를 쓰므로 브라우저 환경에서 돌린다
    environment: 'jsdom',
  },
});
