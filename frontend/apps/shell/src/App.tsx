import { AppBar, Button, Toolbar, Typography } from '@mui/material';
import { lazy } from 'react';
import { Link as RouterLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { UserResponseRoleEnum } from '@eduhub/api-client';
import { useAuth } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import RemoteBoundary from './components/RemoteBoundary';
import LoginPage from './pages/LoginPage';

// NFR-07: 화면은 remote에서 처음 열 때 불러온다. 타입은 remotes.d.ts
const CourseListPage = lazy(() =>
  import('courseMfe/CourseListPage').then((m) => ({ default: m.CourseListPage })),
);
const CourseDetailPage = lazy(() => import('courseMfe/CourseDetailPage'));
const CourseFormPage = lazy(() => import('courseMfe/CourseFormPage'));
const AdminCourseListPage = lazy(() => import('courseMfe/AdminCourseListPage'));
const EnrollButton = lazy(() => import('enrollmentMfe/EnrollButton'));
const MyEnrollmentsPage = lazy(() => import('enrollmentMfe/MyEnrollmentsPage'));
const RosterPage = lazy(() => import('enrollmentMfe/RosterPage'));

// 과정 상세(course-mfe)의 회차 행에 신청 버튼(enrollment-mfe)을 넣는다. 신청하면 상세를 다시 불러온다
function renderSessionAction(sessionId: number, onChanged: () => void) {
  return (
    <RemoteBoundary>
      <EnrollButton sessionId={sessionId} onEnrolled={onChanged} />
    </RemoteBoundary>
  );
}

// NFR-03: 상단 바. 로그인 상태에 따라 메뉴와 로그인·로그아웃이 달라진다
function TopBar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  return (
    <AppBar position="static">
      <Toolbar sx={{ gap: 1 }}>
        <Button color="inherit" component={RouterLink} to="/courses">
          교육과정
        </Button>
        {user && (
          <Button color="inherit" component={RouterLink} to="/my/enrollments">
            내 신청 내역
          </Button>
        )}
        {user?.role === UserResponseRoleEnum.Admin && (
          <Button color="inherit" component={RouterLink} to="/admin/courses">
            과정 관리
          </Button>
        )}
        <span style={{ flexGrow: 1 }} />
        {user ? (
          <>
            <Typography>{user.name}</Typography>
            <Button color="inherit" onClick={logout}>
              로그아웃
            </Button>
          </>
        ) : (
          <Button
            color="inherit"
            component={RouterLink}
            to="/login"
            // 로그인 뒤 지금 화면으로 돌아오게 현재 위치를 넘긴다(이미 /login이면 넘기지 않는다)
            state={location.pathname === '/login' ? undefined : { from: location }}
          >
            로그인
          </Button>
        )}
      </Toolbar>
    </AppBar>
  );
}

/** shell의 화면 주소 (D-24). 라우터와 AuthProvider는 진입점(main.tsx)이나 테스트가 감싼다 */
export default function App() {
  return (
    <>
      <TopBar />
      <Routes>
        <Route
          path="/courses"
          element={
            <RemoteBoundary>
              <CourseListPage />
            </RemoteBoundary>
          }
        />
        <Route
          path="/courses/:courseId"
          element={
            <RemoteBoundary>
              <CourseDetailPage renderSessionAction={renderSessionAction} />
            </RemoteBoundary>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/my/enrollments"
          element={
            <RequireAuth>
              <RemoteBoundary>
                <MyEnrollmentsPage />
              </RemoteBoundary>
            </RequireAuth>
          }
        />
        <Route
          path="/admin/courses"
          element={
            <RequireAuth admin>
              <RemoteBoundary>
                <AdminCourseListPage />
              </RemoteBoundary>
            </RequireAuth>
          }
        />
        <Route
          path="/admin/courses/new"
          element={
            <RequireAuth admin>
              <RemoteBoundary>
                <CourseFormPage />
              </RemoteBoundary>
            </RequireAuth>
          }
        />
        <Route
          path="/admin/courses/:courseId/edit"
          element={
            <RequireAuth admin>
              <RemoteBoundary>
                <CourseFormPage />
              </RemoteBoundary>
            </RequireAuth>
          }
        />
        <Route
          path="/admin/sessions/:sessionId/roster"
          element={
            <RequireAuth admin>
              <RemoteBoundary>
                <RosterPage />
              </RemoteBoundary>
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/courses" replace />} />
      </Routes>
    </>
  );
}
