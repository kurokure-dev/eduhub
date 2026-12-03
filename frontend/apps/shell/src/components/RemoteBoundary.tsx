import { Alert, Box, CircularProgress } from '@mui/material';
import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

// NFR-07: remote 화면을 불러오는 동안 로딩을, 불러오지 못하면(remote가 꺼져 있음 등) 안내를 보여 준다.
// 한 화면의 실패가 상단 바와 다른 화면까지 멈추게 하지 않는다

interface BoundaryProps {
  children: ReactNode;
}

interface BoundaryState {
  failed: boolean;
}

class RemoteErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('remote 화면을 불러오지 못했습니다.', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <Alert severity="error" sx={{ m: 2 }}>
          화면을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Alert>
      );
    }
    return this.props.children;
  }
}

export default function RemoteBoundary({ children }: { children: ReactNode }) {
  // 경로가 바뀌면 오류 상태를 버리고 새로 시도한다
  const { pathname } = useLocation();
  return (
    <RemoteErrorBoundary key={pathname}>
      <Suspense
        fallback={
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        }
      >
        {children}
      </Suspense>
    </RemoteErrorBoundary>
  );
}
