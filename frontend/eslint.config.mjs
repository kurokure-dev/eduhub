// NFR-05: 프론트 정적 검사. CI에서 npm run lint로 실행한다
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // 빌드 결과물과 OpenAPI 스펙에서 생성한 클라이언트(NFR-04)는 검사하지 않는다
    ignores: ['**/dist/**', '**/node_modules/**', 'packages/api-client/src/generated/**'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      // React Compiler를 쓰지 않으므로 v7 권장 묶음 대신 전통적인 훅 규칙 두 개만 켠다.
      // (set-state-in-effect 같은 컴파일러용 규칙은 effect 안 로딩 상태 갱신 패턴을 모두 오류로 본다)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
);
