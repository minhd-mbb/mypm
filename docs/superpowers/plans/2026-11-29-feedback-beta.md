# Kế hoạch: Feedback giai đoạn beta (REQ-20261129-11)

Thiết kế: [2026-11-29-feedback-beta-design.md](../specs/2026-11-29-feedback-beta-design.md).
Làm trong phiên, trên nhánh `feat/feedback`, theo TDD. Chỉ commit khi chủ dự án yêu cầu.

Ràng buộc chung: không thêm thư viện, không thêm component dùng chung; API chạy được trên Node và
Workers; không chạy lệnh ghi lên Supabase.

## Việc 1: bảng và API

- File: `server/db/schema.ts`, `server/migrations/0004_feedback{.sql,.down.sql}`,
  `server/feedback/{store,routes}.ts`, `server/app.ts`.
- Giao diện: `MAX_FEEDBACK_CHARS = 20_000`; `readFeedback(db, userId): Promise<{content, updatedAt}>`;
  `writeFeedback(db, userId, content): Promise<{updatedAt}>`; `feedbackRoutes({ withDb })`.
- Test `server/feedback/routes.db.test.ts`: chưa đăng nhập 401 rỗng; chưa có thì rỗng; lưu rồi đọc
  lại; lưu lần hai ghi đè; nội dung trắng thì xóa; mỗi người chỉ thấy bản của mình; quá dài, ký tự
  NUL, trường lạ trả 400; sai Origin 403.
- Sửa `schema.db.test.ts` (hoàn lại `0004_feedback`), lệnh `truncate` ở các test database.

## Việc 2: giao diện

- File: `src/app/feedback/{api.ts,FeedbackButton.tsx,FeedbackDialog.tsx}`,
  `src/shared/ui/VersionFooter.tsx` (tham số `action`), `src/app/App.tsx`, `src/test/api.ts`.
- Test `src/app/feedback/Feedback.test.tsx`: link chỉ hiện khi đăng nhập; mở thì nạp nội dung cũ, con
  trỏ ở cuối; Save gửi nội dung, đóng, báo ở thanh trạng thái; mở lại thấy nội dung mới; tải lỗi thì
  Save khóa, Thử lại được; lưu lỗi thì popup và nội dung còn; đã sửa thì Esc không đóng, chưa sửa thì
  Esc đóng. `VersionFooter.test.tsx`: `action` sau số build, không bị cắt.

## Việc 3: tài liệu và kiểm tra

- BRD, UI-DESIGN, TRACEABILITY, CHANGE_LOGS; `npm run version:stamp`.
- `npm test`, `npm run test:db`, `npm run build`; xem trên trình duyệt với database test, màn rộng và
  hẹp, sáng và tối.

## Điểm cần soi

- Tải lỗi không được dẫn tới ghi đè bằng nội dung rỗng.
- Nội dung đúng 20.000 ký tự tiếng Việt phải lọt giới hạn cỡ gói.
- Phiên hết khi đang lưu: về trang đăng nhập, không lỗi lạ.
- Điện thoại: popup không tràn, link không bị cắt.
