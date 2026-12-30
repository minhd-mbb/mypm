# Phân quyền chức năng và danh sách Notes — kế hoạch

> **For agentic workers:** dùng `superpowers:executing-plans`, làm trong phiên. Review độc lập bằng một subagent ở
> việc 5 (chủ dự án đã đồng ý).

**Goal:** Superadmin bật, tắt từng chức năng cho user (server chặn thật); danh sách Notes hiện ngày giờ cập nhật.

**Architecture:** quy tắc thuần ở `src/shared/domain/modules.ts` dùng chung server và web. Server chặn bằng một
middleware tra một bảng đường dẫn → chức năng. Web ẩn theo `user.modules` của phiên.

**Spec:** [2026-12-30-phan-quyen-module-va-notes-design.md](../specs/2026-12-30-phan-quyen-module-va-notes-design.md)

## Global Constraints

- Không thêm thư viện. SQL dùng tham số. Mã mà `server/app.ts` import chạy được trên Workers.
- `server/` chỉ import từ `src/` phần `domain/`.
- Lời báo khi bị chặn: `Bạn không được dùng chức năng này.` (403).
- Không chạy lệnh ghi lên Supabase. Test database chỉ trên database local `_test`. **Không commit, push** khi chủ dự
  án chưa yêu cầu (bỏ bước commit của skill).
- Test viết trước, thấy đỏ rồi mới viết mã.

## Review Focus

1. Tab cũ còn mở gửi `PUT grants` thiếu `modules`: 400, không đổi gì (việc 1).
2. Superadmin có cột `blocked_modules` khác rỗng: vẫn dùng đủ 5 (việc 1).
3. Địa chỉ `/`, hoặc `next=` sau đăng nhập trỏ vào chức năng đã tắt: về chức năng đầu tiên được phép (việc 2).
4. Bị tắt khi đang còn thay đổi chưa lưu: lời báo 403 hiện ra, không bị coi là lỗi lạ (việc 2).
5. Đường `/api/checkins/range` và `/api/checkins` cần hai chức năng khác nhau (việc 1).

## Việc 1. Server: quy tắc, migration, chặn API

**Files:** tạo `src/shared/domain/modules.ts` (+test), `server/auth/modules.ts` (+test), `server/auth/modules.db.test.ts`,
migration `0020_user_modules` (+`.down.sql`); sửa `server/db/schema.ts`, `server/auth/{users,sessions}.ts`,
`server/app.ts`, `server/users/{routes,store}.ts`.

**Produces:**

- `MODULE_IDS = ['projects','mindmaps','notes','reports','settings'] as const`, `type ModuleId`,
  `isModuleId(value: unknown): value is ModuleId`, `allowedModules(role: string, blocked: readonly string[]): ModuleId[]`.
- `modulesFor(method: string, path: string): readonly ModuleId[] | null` và
  `requireModule: MiddlewareHandler<AuthEnv>` (đặt sau `requireUser`).
- `User { id; username; role; modules: ModuleId[] }`; `GET /auth/me`, đăng nhập trả `modules`.
- `GET /users/:id/grants` → `{ itemIds, modules }`; `PUT` nhận `{ itemIds, modules }` (bắt buộc cả hai).

Bước:

- [ ] Test `modules.test.ts`: `allowedModules('user', [])` đủ 5; `('viewer', ['notes','la'])` thiếu đúng notes;
  `('superadmin', ['notes'])` đủ 5. `modulesFor`: bảng ở spec mục 3.1, gồm `HEAD /api/items`, `/api/checkins/range`,
  và `null` cho `/api/auth/me`, `/api/users`, `/api/holidays`, `/api/feedback`, `/api/health`.
- [ ] Test database `modules.db.test.ts`: user bị tắt từng chức năng nhận 403 đúng đường, 2xx đường khác; user mới đủ 5;
  `PUT grants` lưu rồi `GET`, `/auth/me` trả đúng; thiếu `modules` hoặc mã lạ → 400 và dữ liệu giữ nguyên; tắt có
  hiệu lực với phiên đang mở.
- [ ] Cài đặt. Cột `blocked_modules text[] NOT NULL DEFAULT '{}'`, ràng buộc `users_blocked_modules_check` (`<@` mảng 5
  mã). `npm run db:generate` sinh SQL; viết `.down.sql` (bỏ ràng buộc và cột). Đọc cột qua `to_json(...)` để không phụ
  thuộc cách driver đọc mảng.
- [ ] `npm test` (phần thuần) và `npm run test:db` xanh.

## Việc 2. Web: menu, định tuyến, tab Phân quyền

**Files:** sửa `src/shared/auth/session.ts`, `src/app/{modules.ts,App.tsx,ModuleSwitcher.tsx}`, `src/app/auth/AuthGate.tsx`,
`src/modules/projects/sync/api.ts`, `src/modules/reports/{views/DueReportView,components/CheckInJournal}.tsx`,
`src/modules/settings/{store/users.ts,components/UserAccessForm.tsx}`, `src/test/api.ts`; test mới
`src/app/ModuleAccess.test.tsx`, bổ sung `src/modules/settings/UsersScreens.test.tsx`.

**Consumes:** việc 1. **Produces:**

- `SessionUser.modules: ModuleId[]`; hook `useCanUse(id: ModuleId): boolean` trong `shared/auth/session.ts`.
- `canAccess(module: ModuleDefinition, user: SessionUser | null): boolean` trong `app/modules.ts`.
- `readAccess(id) → Result<{ itemIds: string[]; modules: ModuleId[] }>`, `writeAccess(id, access)` thay
  `readGrants`, `writeGrants`.

Bước:

- [ ] Test: chức năng bị tắt không có trên menu; vào URL của nó ra "Không tìm thấy"; `/` và `next=` về chức năng đầu
  được phép; không còn chức năng nào ra "Chưa được cấp chức năng nào"; tắt Dự án thì báo cáo không còn liên kết sang
  `/projects`; API trả 403 cho `/changes` thì ném `Rejected` kèm lời báo.
- [ ] Test màn phân quyền: 5 ô chọn theo quyền đang lưu; tắt một ô rồi Lưu gửi đúng `modules` cùng `itemIds`;
  Superadmin thấy 5 ô khóa, không có nút Lưu.
- [ ] Cài đặt; chạy `npm test` xanh.

## Việc 3. Danh sách Notes

**Files:** sửa `src/modules/notes/components/NoteList.tsx`, `src/shared/ui/icons.tsx` (thêm `FolderPlus`), test
`src/modules/notes/NotesModule` hiện có.

- [ ] Test: dòng note có `formatDateTime(updatedAt)` sau tiêu đề, dòng folder không có; nút tên **Folder mới** và
  **Note mới** không có chữ hiển thị, nằm cùng hàng với "Đường dẫn"; có chữ "Sắp xếp".
- [ ] Cài đặt bằng `ToolbarButton` + `Tooltip`, `formatDateTime` có sẵn. `npm test` xanh.

## Việc 4. Kiểm chứng

- [ ] `npm test`, `npm run test:db`, `npm run build`.
- [ ] Thử trên trình duyệt bằng trang thử tạm dùng API giả (không đụng database thật); xóa trang thử sau khi xong.

## Việc 5. Review độc lập

- [ ] Subagent review diff theo `superpowers:requesting-code-review`, trọng tâm: đường API bị lọt, lộ dữ liệu, migration.
- [ ] Xử lý theo `superpowers:receiving-code-review`, chạy lại kiểm chứng.

## Việc 6. Tài liệu

- [ ] BRD (USR-12, USR-13, NOTE-21), TRACEABILITY (REQ-20261230-01, -02), CHANGE_LOGS, `docs/COMPONENTS.md` nếu đổi
  thuộc tính, `docs/DATABASE_SUPABASE.md` nếu cần bước mới; `npm run version:stamp`.
