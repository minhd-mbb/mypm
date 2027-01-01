# Bàn làm việc, đợt 1 (dáng nút, rãnh, chip, tên view, nhãn tiếng Việt) — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (hoặc
> superpowers:subagent-driven-development) để làm từng task. Các bước dùng checkbox (`- [ ]`).

**Goal:** Mọi màn đổi sang ngôn ngữ nút mới và nhãn tiếng Việt, **không đổi cách dùng**.

**Architecture:** Đổi dáng ở component dùng chung (`Button`, `ToolbarButton`, `SegmentedControl`, chip trạng thái) để
các màn tự đổi theo; thêm một component rãnh (`ToolbarTrack`); sửa tay các nút dựng riêng rồi khóa lại bằng test quy
tắc giao diện.

**Tech Stack:** React 19, TypeScript strict, Tailwind CSS 4, Radix, Vitest, Testing Library. Không thêm thư viện.

**Spec:** [docs/superpowers/specs/2027-01-01-ban-lam-viec-design.md](../specs/2027-01-01-ban-lam-viec-design.md)

## Global Constraints

- Làm thẳng trên `main`, không tạo nhánh hay worktree. **Không commit, không push** (chỉ khi chủ dự án yêu cầu); vì
  vậy không task nào có bước commit.
- Không đổi API, database, quyền, cách lưu, `DateInput`, tên trong mã, URL. Không chạy `npm run dev` (đọc `.env.local`).
- Nút bo 8px (`rounded-lg`), chip trạng thái bo 6px (`rounded-md`), badge và số đếm bo 4px (`rounded`).
- Chữ thường đầu câu; `uppercase` chỉ còn ở tiêu đề cột, badge cấp và ô mã.
- Chiều cao: 32px ở hàng công cụ, 40px ở form; `pointer-coarse:min-h-11` giữ nguyên.
- Nhãn: Today → Hôm nay, Urgent → Gấp, Calendar → Lịch, Recurring → Lặp lại, Save → Lưu, Reset → Hoàn lại,
  Assignee → Người phụ trách. Giữ: tên trạng thái, Gantt, Kanban, Excel, Mindmap, Folder mode, Dependency, Check-in.
  Tên cột file Excel xuất ra (`exportSheet.ts`) không đổi.
- Chỉ dùng token màu; cả bốn theme phải đọc được.
- Test trước, thấy fail, rồi mới sửa mã. Test cũ chỉ sửa ở chỗ kế hoạch này đổi có chủ đích.

## Review Focus

1. Hàng công cụ Danh sách và Gantt ở 1280px: chữ 12px rộng hơn 11px, nút không được xuống hàng thứ hai → kiểm ở Task 7.
2. Đường dẫn dài ở đầu trang: tên view không đẩy mất nút đổi theme; hẹp hơn 900px thì xuống dòng riêng → test ở Task 4.
3. Pastel Brown và Grey Paper: nút đang bật phải khác nút tắt (viền `primary`, không chỉ nền) → test ở Task 2.
4. Cảm ứng: nút đổi dáng vẫn cao tối thiểu 44px → test ở Task 1, 2.
5. Đổi nhãn "Today" → "Hôm nay" không được đổi địa chỉ: liên kết đã lưu `/projects/today` vẫn mở đúng → test ở Task 4.

---

### Task 1: `Button` mới, bỏ biến thể `neutral`

**Files:**
- Modify: `src/shared/ui/Button.tsx`, `src/modules/projects/components/DetailPanel.tsx` (hai chỗ `variant="neutral"`),
  `src/modules/projects/components/RecurringPanel.tsx` (một chỗ), `src/modules/projects/components/DetailSave.test.tsx`
- Create: `src/shared/ui/Button.test.tsx`

**Interfaces:**
- Produces: `ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'icon'`; `ButtonProps` còn lại giữ nguyên.

- [ ] **Step 1: Viết test**

```tsx
it('nút bo 8px, chữ thường; nút thường có viền', () => {
  render(<Button size="sm">Lưu</Button>);
  const button = screen.getByRole('button', { name: 'Lưu' });
  expect(button).toHaveClass('rounded-lg', 'border', 'border-line-strong', 'bg-surface', 'font-semibold');
  expect(button).toHaveClass('min-h-8', 'pointer-coarse:min-h-11');
  expect(button.className).not.toMatch(/rounded-full|uppercase|tracking-wide/);
});
it('nút đang bật có viền primary, không chỉ đổi nền', () => {
  render(<Button aria-pressed>Gấp</Button>);
  expect(screen.getByRole('button')).toHaveClass('aria-pressed:border-primary', 'aria-pressed:bg-selected');
});
it('nút chính và nút icon', () => {
  render(<><Button variant="primary">Thêm</Button><Button variant="icon" aria-label="Đóng" /></>);
  expect(screen.getByRole('button', { name: 'Thêm' })).toHaveClass('bg-primary', 'rounded-lg');
  expect(screen.getByRole('button', { name: 'Đóng' })).toHaveClass('size-10', 'rounded-lg');
});
```

Trong `DetailSave.test.tsx` (test kiểu thanh dưới): dòng kỳ vọng `bg-neutral` của nút Reset đổi thành
`toContain('border-line-strong')`.

- [ ] **Step 2: Chạy** `npx vitest run src/shared/ui/Button.test.tsx src/modules/projects/components/DetailSave.test.tsx`
  — Expected: FAIL (còn `rounded-full`, `bg-neutral`).

- [ ] **Step 3: Sửa `Button.tsx`**

```ts
const VARIANT: Record<ButtonVariant, string> = {
  primary: 'border border-transparent bg-primary text-inverse hover:bg-primary-hover',
  outline:
    'border border-line-strong bg-surface text-ink hover:bg-hover aria-pressed:border-primary aria-pressed:bg-selected aria-pressed:text-selected-ink',
  ghost: 'border border-transparent text-ink hover:bg-ink/8',
  danger: 'border border-transparent bg-danger text-inverse hover:opacity-90',
  icon: 'text-secondary hover:bg-ink/8 hover:text-ink',
};
const SIZE = {
  sm: { text: 'min-h-8 px-3 text-xs', square: 'size-8' },
  md: { text: 'min-h-10 px-4 text-sm', square: 'size-10' },
  lg: { text: 'min-h-12 px-5 text-sm', square: 'size-12' },
};
```

Lớp gốc: `rounded-full font-bold tracking-wide` → `rounded-lg font-semibold`. Ba chỗ `variant="neutral"` bỏ thuộc tính
(thành `outline`).

- [ ] **Step 4: Chạy lại** lệnh ở Step 2 — Expected: PASS.

---

### Task 2: Rãnh chọn, `ToolbarButton`, `SegmentedControl`

**Files:**
- Create: `src/shared/ui/track.ts`, `src/shared/ui/ToolbarTrack.tsx`, `src/shared/ui/toolbar.test.tsx`
- Modify: `src/shared/ui/ToolbarButton.tsx`, `src/shared/ui/SegmentedControl.tsx`,
  `src/modules/projects/views/OpenToButtons.tsx`, `src/modules/projects/views/GanttView.tsx` (nhóm zoom),
  `src/modules/mindmaps/views/MapView.tsx` (nhóm "Mở đến")

**Interfaces:**
- Produces: `TRACK: string` và `TrackContext: React.Context<boolean>` (`track.ts`);
  `ToolbarTrack({ label: string, children: ReactNode })` — `role="group"`, `aria-label={label}`.
  `ToolbarButton` và `SegmentedControl` giữ nguyên tham số.

- [ ] **Step 1: Viết test** (`toolbar.test.tsx`)

```tsx
const face = (name: string) => screen.getByRole('button', { name }).firstElementChild!;

it('nút công cụ bo 8px, đang bật có viền primary', () => {
  render(<ToolbarButton aria-pressed>Folder mode</ToolbarButton>);
  expect(screen.getByRole('button')).toHaveClass('rounded-lg', 'min-h-8', 'pointer-coarse:min-h-11');
  expect(face('Folder mode')).toHaveClass('border-line-strong', 'bg-surface', 'group-aria-pressed:border-primary');
  expect(face('Folder mode').className).not.toMatch(/rounded-full|uppercase/);
});
it('trong rãnh: nút không viền, mục đang chọn nổi trên nền surface', () => {
  render(<ToolbarTrack label="Mức zoom"><ToolbarButton aria-pressed>Ngày</ToolbarButton></ToolbarTrack>);
  expect(screen.getByRole('group', { name: 'Mức zoom' })).toHaveClass('rounded-lg', 'border', 'bg-hover');
  expect(face('Ngày')).toHaveClass('border-transparent', 'group-aria-pressed:bg-surface', 'group-aria-pressed:shadow-sm');
  expect(face('Ngày')).not.toHaveClass('border-line-strong');
});
it.each(['field', 'toolbar'] as const)('SegmentedControl %s là rãnh', (variant) => {
  render(<SegmentedControl variant={variant} label="Kiểu xem" value="a" onChange={() => {}}
    options={[{ value: 'a', label: 'Tháng' }, { value: 'b', label: 'Tuần' }]} />);
  expect(screen.getByRole('group', { name: 'Kiểu xem' })).toHaveClass('rounded-lg', 'bg-hover');
  expect(screen.getByRole('radio', { name: 'Tháng' }).parentElement).toHaveClass('rounded-md', 'bg-surface');
  expect(screen.getByRole('radio', { name: 'Tuần' }).parentElement).not.toHaveClass('bg-surface');
});
```

- [ ] **Step 2: Chạy** `npx vitest run src/shared/ui/toolbar.test.tsx` — Expected: FAIL (chưa có `ToolbarTrack`).

- [ ] **Step 3: Làm**

`track.ts`: `TRACK = 'inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-line bg-hover p-0.5'`.

`ToolbarButton`: nút ngoài `min-h-8 rounded-lg` (trong rãnh `min-h-6.5 rounded-md`); mặt trong
`inline-flex items-center gap-1.5 border text-xs leading-4 font-semibold whitespace-nowrap`, cùng chiều cao và bo góc,
`px-2.5` (chỉ icon: `w-8`, trong rãnh `w-6.5`, `justify-center`). Màu:

| Trường hợp | Lớp |
|---|---|
| `neutral` | `border-line-strong bg-surface text-ink group-hover:bg-hover group-aria-pressed:border-primary group-aria-pressed:bg-selected group-aria-pressed:text-selected-ink` |
| `primary` | `border-transparent bg-primary text-inverse group-hover:bg-primary-hover` |
| trong rãnh | `border-transparent text-secondary group-hover:text-ink group-aria-pressed:bg-surface group-aria-pressed:text-ink group-aria-pressed:shadow-sm` |

`SegmentedControl`: `fieldset` dùng `TRACK`; nhãn `rounded-md`, mục chọn `bg-surface font-semibold text-ink shadow-sm`,
mục khác `text-secondary hover:text-ink`; `toolbar` thêm `min-h-6.5 px-2.5 text-xs leading-4`, `field` giữ
`px-3 py-1 text-sm`.

Bọc `ToolbarTrack`: nút cấp ở `OpenToButtons` (`label="Mở đến"`, chữ "Mở đến:" vẫn ở ngoài), ba nút zoom của Gantt
(`label="Mức zoom"`, nút "Hôm nay" đứng ngoài), các nút cấp của `MapView` (`label="Mở đến"`).

- [ ] **Step 4: Chạy** `npx vitest run src/shared src/modules/projects/views src/modules/mindmaps` — Expected: PASS.

---

### Task 3: Chip trạng thái

**Files:**
- Modify: `src/modules/projects/components/common.tsx` (`StatusPill`, `FilterToggle`),
  `src/modules/projects/components/StatusField.tsx`, `src/modules/projects/views/ListView.tsx` (cột Trạng thái),
  `src/modules/projects/views/ListColumns.test.tsx`

**Interfaces:**
- Produces: `StatusPill({ status: Status, weight?: 'normal' | 'semibold' | 'bold' })`, mặc định `semibold`.

- [ ] **Step 1: Sửa test** `ListColumns.test.tsx`, chỗ kỳ vọng `'uppercase', 'text-center', font-…`:

```ts
expect(status_).toHaveClass('text-center');
expect(status_).not.toHaveClass('uppercase');
expect(status_.firstElementChild).toHaveClass('rounded-md', bold ? 'font-bold' : 'font-normal');
```

Thêm một test: ô Trạng thái và cột Chuyển cùng hiện — trong một dòng lá có chữ trạng thái **và** nhóm nút
`role="group"` tên "Trạng thái" gồm năm nút.

- [ ] **Step 2: Chạy** `npx vitest run src/modules/projects/views/ListColumns.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Làm**
  - `StatusPill`: bo `rounded-md`, độ đậm theo `weight`. `UrgentPill` giữ `rounded`.
  - `ListView`: ô Trạng thái hiện `<StatusPill status weight={emphasized ? 'bold' : 'normal'} />`, bỏ `uppercase`; cột
    rộng `w-22` → `w-27` (cả tiêu đề). Cột Chuyển giữ nguyên.
  - `StatusField`: khung và `select` bo `rounded-md`; `select` dùng `text-xs font-semibold`, bỏ `uppercase` và
    `tracking-wide`; `compact` cao `min-h-8`.
  - `FilterToggle`: `rounded-full` → `rounded-lg`.

- [ ] **Step 4: Chạy** `npx vitest run src/modules/projects` — Expected: PASS.

---

### Task 4: Tên view bằng chữ

**Files:**
- Modify: `src/shared/ui/Tabs.tsx`, `src/shared/ui/Tabs.test.tsx`, `src/shared/layout/ModuleFrame.tsx`,
  `src/shared/layout/ModuleFrame.test.tsx`, `src/modules/projects/ProjectsModule.tsx`,
  `src/modules/projects/ViewLinks.test.tsx`, `src/modules/projects/views/TodayCard.test.tsx`

**Interfaces:**
- Produces: `TabsProps.bare?: boolean` (bỏ đường kẻ dưới hàng tab);
  `ModuleFrameProps.tabs?: ReactNode` (hàng tab của module, nằm giữa tiêu đề và `actions`).

- [ ] **Step 1: Viết test**

`ViewLinks.test.tsx`, thay test hiện có:

```tsx
it('thanh trên là tab chữ đúng thứ tự, view đang mở được đánh dấu; địa chỉ giữ nguyên', async () => {
  show(); // /projects/list
  const [header, bottom] = await screen.findAllByRole('navigation', { name: 'Kiểu xem' });
  const links = within(header).getAllByRole('link');
  expect(links.map((a) => a.textContent)).toEqual(
    ['Today', 'Danh sách', 'Calendar', 'Recurring', 'Gantt', 'Kanban', 'Excel', 'Mindmap']);
  expect(within(header).getByRole('link', { name: 'Danh sách' })).toHaveAttribute('aria-current', 'page');
  expect(links[0].getAttribute('href')).toMatch(/^\/projects\/today/);
  expect(within(bottom).getByRole('link', { name: 'Gantt' })).toHaveTextContent('Gantt');
});
```

`ModuleFrame.test.tsx`: dựng `ModuleFrame` với `tabs={<nav aria-label="Thử">x</nav>}`; vỏ bọc của `nav` có
`order-last`, `w-full`, `@min-[900px]:order-none`, `@min-[900px]:w-auto`; `header` có `flex-wrap`.
`Tabs.test.tsx`: có `bare` thì `nav` không có `border-b`.
`TodayCard.test.tsx`: xóa `describe('tooltip nút đổi view')` (tab chữ không còn tooltip).

- [ ] **Step 2: Chạy** `npx vitest run src/shared/ui/Tabs.test.tsx src/shared/layout src/modules/projects/ViewLinks.test.tsx`
  — Expected: FAIL.

- [ ] **Step 3: Làm**
  - `ModuleFrame`: `header` thành `@container flex min-h-14 shrink-0 flex-wrap items-center gap-x-2`; tiêu đề
    `h-14 min-w-0 flex-1`; `tabs` bọc trong `div` `order-last w-full min-w-0 @min-[900px]:order-none @min-[900px]:w-auto`,
    đặt trước `actions`.
  - `ViewLinks` vị trí `header`: `<div className="hidden sm:block">` chứa `<Tabs bare label="Kiểu xem" …>` với
    `to: viewPath(key)`, `active: view === key`; truyền vào `tabs` thay cho `actions`. Vị trí `bottom` giữ nguyên.
    Bỏ import `Tooltip` không còn dùng.

- [ ] **Step 4: Chạy** `npx vitest run src/shared src/modules/projects` — Expected: PASS.

---

### Task 5: Nút dựng tay, ô chọn, nút lưới lịch; khóa bằng test quy tắc

**Files:**
- Modify: `src/shared/styles/guardrails.test.ts`, `src/shared/styles/index.css` (`button.toolbar-chip`, `select.field`),
  `src/app/App.tsx`, `src/app/ModuleSwitcher.tsx`, `src/modules/mindmaps/components/MapList.tsx`,
  `src/modules/notes/components/RowMenu.tsx`, `src/modules/notes/components/diagram/ObjectActions.tsx` (hai thanh nổi),
  `src/modules/projects/components/{CheckInCell,DependencyDialog,ReorderHandle,Sidebar}.tsx`,
  `src/modules/projects/views/{GanttView,ListView,TodayView}.tsx` (nút khoanh, nút mở nhánh),
  `src/modules/reports/components/CheckInJournal.tsx`, `src/modules/settings/views/UserList.tsx`,
  `src/shared/mindmap/nodeParts.tsx`, `src/shared/ui/{PasswordInput,PlusButton}.tsx`

**Interfaces:** không đổi tham số component nào.

- [ ] **Step 1: Viết test** trong `guardrails.test.ts`

```ts
/** Số dòng khớp trong từng file còn khớp. */
const lines = (pattern: RegExp) =>
  Object.fromEntries(
    containing(pattern).map((path) => [
      path,
      (readFileSync(path, 'utf8') as string).split('\n').filter((line) => pattern.test(line)).length,
    ]),
  );

// Còn tròn: hình không phải nút lệnh (avatar, chấm màu, tay nắm, dấu nhánh, tiến độ, số đếm, mốc).
it('nút không còn dạng viên thuốc', () => {
  expect(lines(/rounded-full|9999px/)).toEqual({
    'src/app/auth/UserMenu.tsx': 2,
    'src/modules/notes/components/diagram/DiagramBlock.tsx': 1,
    'src/modules/notes/components/diagram/LineNode.tsx': 1,
    'src/modules/notes/components/diagram/ObjectActions.tsx': 1,
    'src/modules/projects/views/CalendarView.tsx': 1,
    'src/modules/projects/views/GanttView.tsx': 1,
    'src/modules/projects/views/ListView.tsx': 2,
    'src/modules/reports/components/CheckInGrid.tsx': 1,
    'src/shared/ui/ColorSwatches.tsx': 2,
    'src/shared/ui/TreeGuides.tsx': 1,
  });
});

// Viết hoa bằng CSS: chỉ tiêu đề cột, badge cấp, ô mã.
it('chữ IN HOA chỉ ở tiêu đề cột, badge cấp và ô mã', () => {
  expect(lines(/\buppercase\b/)).toEqual({
    'src/app/auth/LoginPage.tsx': 1,
    'src/modules/projects/components/CheckInHistory.tsx': 1,
    'src/modules/projects/components/common.tsx': 1,
    'src/modules/projects/components/CreatePanel.tsx': 1,
    'src/modules/projects/components/RecurringWeek.tsx': 1,
    'src/modules/projects/views/CalendarView.tsx': 1,
    'src/modules/projects/views/ListView.tsx': 2,
    'src/modules/projects/views/SheetView.tsx': 2,
    'src/modules/reports/components/CheckInGrid.tsx': 4,
    'src/shared/styles/index.css': 1,
  });
});
```

- [ ] **Step 2: Chạy** `npx vitest run src/shared/styles/guardrails.test.ts` — Expected: FAIL, liệt kê đúng các file ở
  mục Files. File lạ hiện ra thì xem nó là nút (sửa) hay hình (thêm vào bảng, ghi ruling).

- [ ] **Step 3: Làm**
  - Mỗi nút trong mục Files: `rounded-full` → `rounded-lg`; bỏ `uppercase`, `tracking-wide`; `font-bold` của liên kết
    dạng nút (`SkipLink`, "Thêm user") → `font-semibold`. Số thứ tự ở `DependencyDialog` và số đếm ở `nodeParts`: `rounded`.
  - `CheckInJournal`: tiêu đề "Nhật ký" bỏ `uppercase`.
  - `button.toolbar-chip`: viền `1px solid var(--color-border-strong)`, `border-radius: 0.5rem`, nền
    `var(--color-bg-surface)`, `min-height: 2rem`, `font-size: 0.75rem`, `font-weight: 600`, bỏ `text-transform`,
    `letter-spacing`; hover `border-color: var(--color-primary)` giữ.
  - `select.field`: viền `var(--color-border-strong)`, `border-radius: 0.5rem`, nền `var(--color-bg-surface)`,
    `font-weight: 600`, bỏ `text-transform`, `letter-spacing`.

- [ ] **Step 4: Chạy** `npm test` — Expected: PASS.

---

### Task 6: Nhãn tiếng Việt

**Files:**
- Modify (mã): `ProjectsModule.tsx` (Hôm nay, Lịch, Lặp lại), `views/CalendarView.tsx` ("Kiểu xem Lịch"),
  `views/RecurringView.tsx` ("Kiểu xem Lặp lại"), `views/TodayView.tsx` (hai tab, màn rỗng, tên danh sách),
  `views/KanbanView.tsx` (cột Hôm nay), `views/SheetView.tsx` (tên cột, nút Lưu),
  `components/{TodayButton,common,CreatePanel,DetailPanel,RecurringPanel}.tsx`, `components/useStatusChange.tsx`,
  `store/today.ts`, `sync/todayApi.ts` (đều trong `src/modules/projects/`),
  `src/modules/notes/views/NoteEditor.tsx`, `src/app/feedback/FeedbackDialog.tsx`, `server/today/store.ts`
- Modify (test): mọi test đang tìm theo nhãn cũ

**Interfaces:** chỉ đổi chuỗi hiển thị; mã `ViewKey`, `tab=urgent`, trường `urgent`, `assignee` giữ nguyên.

- [ ] **Step 1: Đổi kỳ vọng trong test** sang nhãn mới (gồm danh sách tám tên ở `ViewLinks.test.tsx`). Nhãn ghép:
  `Hôm nay: <tên>`, `Bỏ khỏi Hôm nay: <tên>`, `Hôm nay (n)`, `Gấp (n)`, `<n> mục con đang Gấp`, `…, Gấp`.
  Chỗ nào trùng tên với nút "Hôm nay" có sẵn (Lịch, Gantt, Báo cáo) thì tìm trong vùng của bảng chi tiết.

- [ ] **Step 2: Chạy** `npm test` — Expected: FAIL ở các test vừa đổi.

- [ ] **Step 3: Đổi chuỗi trong mã** theo bảng ở Global Constraints. Câu dài: "Không có việc Gấp", "Bật cờ Gấp ở Chi
  tiết…", "…bấm nút Hôm nay, hoặc kéo card vào cột Hôm nay ở Kanban.", "…bấm Lưu hoặc hết giờ tự lưu.",
  "Danh sách Hôm nay chỉ chứa tối đa N mục. Bỏ bớt dấu rồi thử lại."

- [ ] **Step 4: Chạy** `npm test` — Expected: PASS. Rồi tìm sót:

```bash
grep -rnE ">\s*(Today|Urgent|Save|Reset)\b|'(Today|Urgent|Save|Reset|Assignee|Calendar|Recurring)'|^\s*(Today|Urgent|Save|Reset)\s*$|(nút|cột|cờ|việc|dấu|thứ tự|bấm) (Today|Urgent|Save)\b" src server --include=*.ts --include=*.tsx | grep -v "\.test\."
```

Expected: chỉ còn các dòng trong `domain/exportSheet.ts`.

---

### Task 7: Tài liệu và kiểm chứng

**Files:** `AGENTS.md` (mục 2, quy tắc nút), `UI-DESIGN.md` (mục 2, 3, 4, 5.0, 5.1, 5.2, 8), `docs/COMPONENTS.md`,
`brd/BRD_myPM.md` (UIX-02, UIX-03; ghi chú nhãn hiển thị Hôm nay, Gấp), `TRACEABILITY.md`, `CHANGE_LOGS.md`,
`version.json`

- [ ] **Step 1:** Cập nhật tài liệu theo spec mục 4, 5, 13; `docs/COMPONENTS.md` thêm `ToolbarTrack`, `Tabs.bare`,
  `ModuleFrame.tabs`, `StatusPill.weight`, bỏ `neutral`.
- [ ] **Step 2:** `npm test` — Expected: mọi test PASS (trước đợt này: 2513). `npm run build` — Expected: thành công.
- [ ] **Step 3:** Xem trên trình duyệt với API giả và dữ liệu giả (script tạm trong scratchpad, không đưa vào repo):
  - 1280×800 và 1440×900: tên view cùng hàng tiêu đề; hàng công cụ Danh sách, Gantt một hàng; không cuộn ngang cả trang.
  - 1024×768: tên view xuống dòng riêng, nút đổi theme còn nguyên.
  - Sáng, Tối, Pastel Brown, Grey Paper: nút bật khác nút tắt, mục chọn trong rãnh nhìn ra được, focus thấy rõ.
  - Hôm nay, Danh sách, Lịch, Lặp lại, Gantt, Kanban, Excel, Mindmap, drawer chi tiết, Báo cáo, Notes, Cài đặt,
    Đăng nhập: không nút nào vỡ chữ; console không lỗi.
- [ ] **Step 4:** `npm run version:stamp`; thêm dòng CHANGE_LOGS; TRACEABILITY REQ-20270101-05 ghi "Đợt 1 đã làm,
  chờ chủ dự án xem", cột Commit "Chưa commit".
