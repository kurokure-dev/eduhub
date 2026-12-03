import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import CourseDetailPage from './pages/CourseDetailPage';
import { CourseListPage } from './pages/CourseListPage';

// 단독 실행용 진입점 (3001). 실제 서비스 화면은 shell(3000)이 이 앱의 화면을 remote로 불러와 조립한다 (NFR-07).
// 로그인·상단 바·신청 버튼은 shell이 맡으므로 여기서는 목록과 상세만 띄운다
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/courses" element={<CourseListPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="*" element={<Navigate to="/courses" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
