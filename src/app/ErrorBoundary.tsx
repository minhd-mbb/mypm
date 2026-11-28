import { Component, type ReactNode } from 'react';
import { Button } from '../shared/ui/Button';
import { EmptyState } from '../shared/ui/EmptyState';

/** Lỗi trong một module không làm trắng cả ứng dụng, và không hiện chi tiết kỹ thuật ra màn hình. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex-1">
        <EmptyState
          tone="error"
          title="Đã xảy ra lỗi"
          description="Hãy tải lại trang. Nếu vẫn lỗi, đặt lại dữ liệu trong Cài đặt."
          action={
            <Button variant="primary" onClick={() => window.location.assign('/')}>
              Tải lại
            </Button>
          }
        />
      </div>
    );
  }
}
