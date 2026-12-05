# Quản lý user và phân quyền (đợt C) — kế hoạch

> **For agentic workers:** dùng `superpowers:executing-plans`, làm trong phiên, không subagent.

**Goal:** Superadmin quản lý user; user chỉ thấy, sửa phần được gán; server là chốt chặn.

**Architecture:** một bộ quy tắc ở `domain/access.ts` dùng chung server và web; server kiểm quyền trong cùng
transaction ghi và lọc đọc bằng SQL; giao diện chỉ ẩn, khóa.

**Spec:** [2026-12-05-quan-ly-user-phan-quyen-design.md](../specs/2026-12-05-quan-ly-user-phan-quyen-design.md)

## Ràng buộc chung

- Không thêm thư viện; SQL dùng tham số; mã server chạy được trên Workers.
- Superadmin không tốn thêm truy vấn; người khác tăng tối đa 1–2 truy vấn mỗi request đọc.
- Không có quyền với mục **không thấy** trả giống mục không tồn tại. Mục thấy được nhưng không có quyền:
  `Không có quyền thực hiện thao tác này.`
- Test database chỉ trên database local `_test`. Không chạy gì lên Supabase. Không commit khi chưa được yêu cầu.

## Quyết định thêm (AI) so với spec

- Dữ liệu trả cho người không phải Superadmin chỉ thêm cờ `frame: true` ở Space khung; ngày, trạng thái của khung gửi
  giá trị giả (web tính lại từ Project con).
- Admin được ghi ngày, trạng thái, % của Space được gán: web gửi các giá trị này khi Space mất Project cuối.
- Không cấp lại mật khẩu cho chính mình ở màn quản lý (dùng Đổi mật khẩu).
- `role` mặc định trong bảng đổi thành `viewer`; script `create` ghi rõ `superadmin`.

## Review Focus

- Gói thay đổi trộn mục được phép và không được phép: không gì được ghi.
- Gán Project rồi chuyển Epic sang Project cùng Space nhưng không được gán: bị từ chối.
- Hạ level hoặc gỡ quyền khi user đang mở trang: request ghi kế tiếp bị từ chối, tải lại không còn thấy.
- Hai request cùng khóa hai Superadmin cuối: không bao giờ còn 0 Superadmin hoạt động.
- Gán mã mục không phải Space, Project hoặc không tồn tại: từ chối, quyền cũ giữ nguyên.

## Việc

### 1. Quy tắc và schema
`src/modules/projects/domain/access.ts`: `ROLES`, `Role`, `ROLE_LABEL`, `isRole`, `canCreate(role, type)` (dùng cho cả
xóa, chuyển), `canPatch(role, type, fields)`, `canWrite(role)`. Migration `0011`: `auth_app.grants(user_id, item_id)`,
ràng buộc `role`, mặc định `viewer`, thu quyền; `.down.sql`.

### 2. Server: lọc đọc, chặn ghi
`server/write/access.ts`: `Actor {id, role}`, `scopesOf(tx, actor, ids) → Map<id, {type, visible, inside, spaceGranted}>`.
Sửa `readItemsJson(db, actor)`, `applyChanges`, `createItem`, `createBatch`, check-in, việc lặp lại.
Test `server/write/access.db.test.ts` cho từng level, gồm trường hợp bị từ chối.

### 3. API `/api/users` (chỉ Superadmin; người khác nhận 404)
`GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`, `GET|PUT /:id/grants`, `POST /:id/password`, `GET /containers`.
`server/users/{routes,store}.ts`; khóa bảng khi kiểm "còn ít nhất một Superadmin"; ghi `logEvent`, không ghi mật khẩu.

### 4. Màn Người dùng
`shared/ui/Tabs.tsx` (liên kết); `modules/settings/users/*` (lazy); mục "Người dùng" chỉ Superadmin.

### 5. Khóa thao tác ở bốn view
Hook quyền trong module Dự án từ `domain/access.ts`; ẩn nút thêm, xóa, check-in, kéo; ô nhập chỉ đọc; màn trống
khi chưa được gán gì.

### 6. Kiểm chứng và tài liệu
`npm run test:db`, `npx vitest run --maxWorkers=4`, `npm run build`, thử trình duyệt; BRD, DATA_WRITE_POLICY,
COMPONENTS, UI-DESIGN, TRACEABILITY, CHANGE_LOGS, version stamp.
