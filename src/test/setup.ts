/** Cấu hình chung cho mọi test. */
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';
import { floatMessage } from '../shared/lib/floatMessage';

// Mặc định findBy*, waitFor chờ 1 giây: không đủ khi máy build chậm hoặc đang chạy nhiều file song song.
configure({ asyncUtilTimeout: 10_000 });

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
