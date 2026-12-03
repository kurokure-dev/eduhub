import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// NFR-07: shell은 Module Federation 호스트다. 화면은 remote(course-mfe 3001, enrollment-mfe 3002)에서 불러온다
const singleton = { singleton: true };

// /api 요청을 로컬 백엔드로 넘겨 CORS 설정 없이 개발한다 (NFR-03: 같은 출처 요청에만 토큰을 붙인다)
const apiProxy = { '/api': 'http://localhost:8080' };

// D-58: npm run build:deploy(--mode deploy)로 빌드하면 remote를 같은 주소의 /mfe/<앱>/ 에서 받는다.
// 개발 서버·미리보기·일반 build는 지금처럼 각 remote의 개발 서버 주소를 쓴다
const remoteEntry = (deploy: boolean, port: number, path: string) =>
  deploy ? `/mfe/${path}/remoteEntry.js` : `http://localhost:${port}/remoteEntry.js`;

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // 테스트에서는 remoteEntry를 불러오지 않는다. remote 화면은 테스트에서 vi.mock으로 대신한다
    ...(process.env.VITEST
      ? []
      : [
          federation({
            name: 'shell',
            remotes: {
              courseMfe: {
                type: 'module',
                name: 'courseMfe',
                entry: remoteEntry(mode === 'deploy', 3001, 'course'),
              },
              enrollmentMfe: {
                type: 'module',
                name: 'enrollmentMfe',
                entry: remoteEntry(mode === 'deploy', 3002, 'enrollment'),
              },
            },
            // NFR-03: @eduhub/api-client를 singleton으로 공유해야 토큰 저장소·axios 인스턴스가 하나다
            shared: {
              react: singleton,
              'react-dom': singleton,
              'react-router-dom': singleton,
              '@mui/material': singleton,
              '@emotion/react': singleton,
              '@eduhub/api-client': singleton,
            },
            // remote 타입은 src/remotes.d.ts에 직접 선언한다
            dts: false,
          }),
        ]),
  ],
  server: {
    port: 3000,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    port: 3000,
    strictPort: true,
    proxy: apiProxy,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    // 병렬 실행에서 파일 첫 테스트는 MUI·jsdom 초기 로딩이 느려 기본 5초를 넘기기도 한다
    testTimeout: 15000,
  },
}));
