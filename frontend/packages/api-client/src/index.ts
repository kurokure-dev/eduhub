// src/generated는 npm run generate:api로 만든다. 손으로 고치지 않는다
import {
  AdminCourseApi,
  AdminEnrollmentApi,
  AuthApi,
  CourseApi,
  EnrollmentApi,
} from './generated';
import { apiConfig, http } from './auth';

export * from './generated';
export * from './auth';

// NFR-03: API 인스턴스는 이 파일에서만 만든다.
// 같은 출처의 /api로 요청하고(apiConfig), 인증 헤더는 http 인스턴스의 인터셉터가 붙인다.
// Module Federation에서 이 패키지를 singleton으로 공유하므로 shell과 remote가 같은 인스턴스를 쓴다 (NFR-07)
export const authApi = new AuthApi(apiConfig, undefined, http);
export const courseApi = new CourseApi(apiConfig, undefined, http);
export const enrollmentApi = new EnrollmentApi(apiConfig, undefined, http);
export const adminCourseApi = new AdminCourseApi(apiConfig, undefined, http);
export const adminEnrollmentApi = new AdminEnrollmentApi(apiConfig, undefined, http);
