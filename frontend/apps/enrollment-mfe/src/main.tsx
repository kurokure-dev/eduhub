import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MyEnrollmentsPage from './pages/MyEnrollmentsPage';
import RosterPage from './pages/RosterPage';

// 단독 실행용 진입점 (3002). 실제 서비스 화면은 shell(3000)이 이 앱의 화면을 remote로 불러와 조립한다 (NFR-07).
// 로그인·상단 바·권한 확인은 shell이 맡으므로 여기서는 내 신청 내역과 명단만 띄운다
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/my/enrollments" element={<MyEnrollmentsPage />} />
        <Route path="/admin/sessions/:sessionId/roster" element={<RosterPage />} />
        <Route path="*" element={<Navigate to="/my/enrollments" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
