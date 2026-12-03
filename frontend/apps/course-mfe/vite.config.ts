import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// NFR-07: course-mfe는 과정 화면을 내보내는 Module Federation remote다. shell(3000)이 remoteEntry.js로 불러온다
const singleton = { singleton: true };

// /api 요청을 로컬 백엔드로 넘겨 CORS 설정 없이 개발한다 (단독 실행용)
const apiProxy = { '/api': 'http://localhost:8080' };

export default defineConfig(({ mode }) => ({
  // D-58: npm run build:deploy(--mode deploy)로 빌드하면 같은 주소의 /mfe/course/ 아래에서 서비스된다
  base: mode === 'deploy' ? '/mfe/course/' : '/',
  plugins: [
    react(),
    // 테스트에서는 federation을 쓰지 않는다
    ...(process.env.VITEST
      ? []
      : [
          federation({
            name: 'courseMfe',
            filename: 'remoteEntry.js',
            exposes: {
              './CourseListPage': './src/pages/CourseListPage.tsx',
              './CourseDetailPage': './src/pages/CourseDetailPage.tsx',
              './CourseFormPage': './src/pages/CourseFormPage.tsx',
              './AdminCourseListPage': './src/pages/AdminCourseListPage.tsx',
            },
            // shell과 같아야 한다. NFR-03: @eduhub/api-client가 하나여야 토큰 저장소·axios 인스턴스를 함께 쓴다
            shared: {
              react: singleton,
              'react-dom': singleton,
              'react-router-dom': singleton,
              '@mui/material': singleton,
              '@emotion/react': singleton,
              '@eduhub/api-client': singleton,
            },
            dts: false,
          }),
        ]),
  ],
  server: {
    port: 3001,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    port: 3001,
    strictPort: true,
    proxy: apiProxy,
  },
}));
