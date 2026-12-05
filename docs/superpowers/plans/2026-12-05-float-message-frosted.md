# Float message và frosted blur — kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (thực thi trong phiên, theo `AGENTS.md`).

**Goal:** component float message dùng chung, thuộc tính frosted blur, tài liệu component.

**Architecture:** trạng thái ở store zustand ngoài React (`floatMessage.show` gọi được từ bất kỳ đâu); một vùng hiển thị
gắn ở `App`, mỗi vị trí một `Toast.Provider` + `Viewport` của Radix. Frosted là một lớp CSS và một hàm sinh props.

**Tech Stack:** React, zustand, `@radix-ui/react-toast` (đã có), Tailwind. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-05-float-message-frosted-design.md`

## Global Constraints

- REQ-20261205-01 (frosted), REQ-20261205-02 (float message, tài liệu).
- Mặc định: `startEvent 'action'`, `timeout 10`, `highlight false`, `location 'top-right'`, `order 5`, `category 'default'`,
  `closeButton true`, `frosted 30`. Chức năng của app truyền `timeout: 5`.
- Trượt vào, ra 290ms; `prefers-reduced-motion` thì không trượt. Nhòe 16px. Rộng tối đa `100ch`.
- Chỉ token màu; nội dung chỉ là chữ. `FooterNotice` giữ nguyên.
- Không commit (chờ chủ dự án).

## Review Focus

- `content` rỗng hoặc toàn khoảng trắng → không hiện gì.
- Chuỗi dài không có khoảng trắng → vẫn xuống dòng, không tràn màn hình.
- `timeout`, `order`, `frosted` sai (0, âm, `NaN`) → dùng mặc định hoặc kẹp vào khoảng.
- Gọi lặp cùng nội dung liên tục → một thông báo, đếm giờ lại.
- Bấm nút đóng khi hộp thoại đang mở → hộp thoại vẫn mở.

---

### Task 1: Store và vùng hiển thị float message

**Files:** Create `src/shared/lib/floatMessage.ts`, `src/shared/ui/FloatMessages.tsx`,
`src/shared/ui/FloatMessages.test.tsx`; Modify `src/shared/styles/tokens.css`, `src/shared/styles/index.css`,
`src/app/App.tsx`, `src/test/setup.ts`; Create `src/shared/lib/frosted.ts`.

**Interfaces — Produces:**

```ts
// shared/lib/frosted.ts
export const DEFAULT_FROST = 30;
export function frostProps(frosted: boolean | number | undefined): { className: string; style?: CSSProperties };
// shared/lib/floatMessage.ts
export type FloatHighlight = false | 'success' | 'warning' | 'error' | 'info';
export type FloatLocation = 'top-right' | 'bottom-right' | 'top-center';
export interface FloatMessageOptions { content: string; startEvent?: 'action' | 'load'; timeout?: number;
  highlight?: FloatHighlight; location?: FloatLocation; order?: number; category?: string; closeButton?: boolean; frosted?: number; }
export const floatMessage: { show(o: FloatMessageOptions): number; dismiss(id: number): void;
  dismissCategory(category: string): void; clear(): void };
export const useFloatMessages; // { items: FloatItem[] }, FloatItem có id, revision, seq, open, waiting
export function byPriority(a: FloatItem, b: FloatItem): number; // order giảm dần, rồi seq giảm dần
// shared/ui/FloatMessages.tsx
export function FloatMessages(): JSX.Element;
```

- [ ] Step 1: test (fake timers khi đo giờ): hiện nội dung và nút `Đóng thông báo`; tự đóng ở đúng 10000ms, `timeout: 5`
  ở 5000ms; trỏ vào thì dừng đếm; `closeButton: false` không có nút; `order` lớn đứng trên, bằng nhau thì mới đứng trên
  (`style.order`); mỗi `location` một danh sách; `highlight: 'error'` có chữ ẩn `Lỗi`; `dismissCategory` chỉ đóng nhóm
  đó; `startEvent: 'load'` chờ sự kiện `load` khi `readyState !== 'complete'`; nội dung trắng không hiện; trùng nội dung
  không chồng và đếm lại; `timeout`/`order` sai về mặc định; bấm đóng khi `Dialog` mở thì `onClose` của dialog không chạy.
- [ ] Step 2: `npx vitest run src/shared/ui/FloatMessages.test.tsx` → FAIL (chưa có module).
- [ ] Step 3: viết mã. `Toast.Root` nhận `duration` ms, `key={id:revision}`, `style.order` (portal không giữ thứ tự DOM);
  `dismiss` đặt `open: false` rồi bỏ khỏi danh sách sau 290ms; hotkey `['altKey','KeyT']`; viewport `pointer-events-none`,
  thẻ `pointer-events-auto`, `z-[60]`; `App` gắn `<FloatMessages />` và `floatMessage.clear()` khi phiên thành `out`;
  `setup.ts` gọi `floatMessage.clear()` sau mỗi test.
- [ ] Step 4: test file PASS.

### Task 2: Frosted cho `Dialog`, `Drawer`

**Files:** Modify `src/shared/ui/Dialog.tsx`, `Drawer.tsx`, `src/shared/styles/index.css`; Test `src/shared/ui/frosted.test.tsx`.

**Interfaces — Consumes:** `frostProps`. **Produces:** `DialogProps.frosted?`, `DrawerProps.frosted?: boolean | number`.

- [ ] Step 1: test: mặc định không có lớp `frosted`; `frosted` → lớp `frosted` và `--frost-opacity: 30%`; `frosted={50}` →
  `50%`; `frosted={0}` → `0%`; `150` → `100%`; `NaN` → `30%`.
- [ ] Step 2: chạy → FAIL. - [ ] Step 3: thêm thuộc tính; đối chiếu skill `frosted-glass-backdrop-filter`. - [ ] Step 4: PASS.

### Task 3: Chuyển thông báo

**Files:** Modify `modules/projects/components/CheckInPopup.tsx`, `RecurringPanel.tsx` (chỉ nhánh xóa),
`views/useReorder.ts`, `views/MindmapView.tsx` (hai thông báo), test tương ứng.

- [ ] Step 1: đổi test sang đọc `useFloatMessages` (nội dung, `highlight`, `timeout: 5`) theo bảng mục 5 của spec.
- [ ] Step 2: chạy → FAIL. - [ ] Step 3: thay lời gọi. - [ ] Step 4: `npm test` PASS.

### Task 4: Tài liệu

**Files:** Create `docs/COMPONENTS.md`; Modify `AGENTS.md`, `UI-DESIGN.md`, `brd/BRD_myPM.md` (THEM-09),
`TRACEABILITY.md`, `CHANGE_LOGS.md`.

- [ ] Viết theo spec mục 6; đối chiếu từng thuộc tính với mã. `npm run version:stamp`.

### Task 5: Kiểm chứng

- [ ] `npm test`, `npm run build` PASS.
- [ ] Trình duyệt: ba vị trí, hộp thoại mở, 375px và 1366px, sáng và tối; đo tương phản chữ trên nền 30%.
