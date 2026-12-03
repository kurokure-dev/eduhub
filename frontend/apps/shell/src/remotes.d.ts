// NFR-07: remote가 expose하는 화면의 타입. federation 플러그인의 dts 생성은 끄고(dts: false) 여기서 직접 선언한다.
// remote 쪽 export 모양이 바뀌면 이 파일도 함께 고친다

declare module 'courseMfe/CourseListPage' {
  import type { ComponentType } from 'react';
  export const CourseListPage: ComponentType;
}

declare module 'courseMfe/CourseDetailPage' {
  import type { ComponentType, ReactNode } from 'react';
  export interface CourseDetailPageProps {
    /** 회차 행의 동작 칸. shell이 enrollment-mfe의 신청 버튼을 넣는다. onChanged를 부르면 상세를 다시 불러온다 */
    renderSessionAction?: (sessionId: number, onChanged: () => void) => ReactNode;
  }
  const CourseDetailPage: ComponentType<CourseDetailPageProps>;
  export default CourseDetailPage;
}

declare module 'courseMfe/CourseFormPage' {
  import type { ComponentType } from 'react';
  const CourseFormPage: ComponentType;
  export default CourseFormPage;
}

declare module 'courseMfe/AdminCourseListPage' {
  import type { ComponentType } from 'react';
  const AdminCourseListPage: ComponentType;
  export default AdminCourseListPage;
}

declare module 'enrollmentMfe/EnrollButton' {
  import type { ComponentType } from 'react';
  export interface EnrollButtonProps {
    sessionId: number;
    onEnrolled?: () => void;
  }
  const EnrollButton: ComponentType<EnrollButtonProps>;
  export default EnrollButton;
}

declare module 'enrollmentMfe/MyEnrollmentsPage' {
  import type { ComponentType } from 'react';
  const MyEnrollmentsPage: ComponentType;
  export default MyEnrollmentsPage;
}

declare module 'enrollmentMfe/RosterPage' {
  import type { ComponentType } from 'react';
  const RosterPage: ComponentType;
  export default RosterPage;
}
