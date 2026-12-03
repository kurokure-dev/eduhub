import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// vite.config.ts가 모드별 설정(D-58)이라 함수로 받아 합친다
export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.ts'],
      // 병렬 실행에서 파일 첫 테스트는 MUI·jsdom 초기 로딩이 느려 기본 5초를 넘기기도 한다
      testTimeout: 15000,
    },
  }),
);
