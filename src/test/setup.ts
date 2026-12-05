/** Cấu hình chung cho mọi test. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { floatMessage } from '../shared/lib/floatMessage';

afterEach(() => {
  cleanup();
  floatMessage.clear();
  // Test chạy ở môi trường node (mã phía server) không có window.
  if (typeof window !== 'undefined') window.localStorage?.clear();
});

// jsdom chưa có Pointer Capture; Radix Toast cần khi bấm vào thông báo (thao tác vuốt).
if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
}
