# Component dùng chung của MyPM

Tra thuộc tính khi gọi component. Quy tắc thiết kế (token, bố cục, khi nào dựng component mới) ở
[UI-DESIGN.md](../UI-DESIGN.md). **Thêm component dùng chung hoặc đổi thuộc tính thì cập nhật file này trong cùng
thay đổi.** Component riêng của module Dự án liệt kê ở `UI-DESIGN.md` mục 5.0.

Đường dẫn tính từ `src/`. Dấu `?` là không bắt buộc.

| Component | Dùng để |
|---|---|
| [Float message](#float-message) | Báo tin ngắn, tự đóng |
| [Frosted blur](#frosted-blur) | Nền mờ kiểu kính cho bề mặt nổi |
| [FooterNotice](#footernotice) | Xác nhận đã lưu, ở thanh trạng thái |
| [Button](#button), [ToolbarButton](#toolbarbutton), [Icons](#icons), [Dialog](#dialog), [Drawer](#drawer) | Nút, hộp thoại, bảng trượt |
| [Toast](#toast), [Tooltip](#tooltip) | Thông báo có nút hành động, nhãn nổi |
| [Menu](#menu) | Menu thả xuống |
| [SaveStatus](#savestatus) | Trạng thái tự lưu ở thanh trạng thái |
| [PasswordInput](#passwordinput), [DateInput](#dateinput), [PercentSlider](#percentslider), [SegmentedControl](#segmentedcontrol), [TreeGuides](#treeguides) | Nhập, chọn, cây |
| [Tabs](#tabs) | Hàng tab, mỗi tab một địa chỉ |
| [ToolbarTrack](#toolbartrack) | Rãnh cho nhóm nút bật tắt |
| [EmptyState](#emptystate), [VersionFooter](#versionfooter), [ResizeHandle](#resizehandle) | Trạng thái màn hình, bố cục |
| [ModuleFrame](#moduleframe), [NotFoundPage](#notfoundpage) | Khung trang |

---

## Float message

`shared/lib/floatMessage.ts` (gọi), `shared/ui/FloatMessages.tsx` (hiển thị, đã gắn sẵn một lần ở `app/App.tsx`,
nơi dùng không phải gắn thêm).

**Quy tắc:** chức năng có hiển thị thông báo phải dùng float message với `timeout: 5`. Riêng xác nhận đã lưu dùng
[FooterNotice](#footernotice).

```ts
import { floatMessage } from '../shared/lib/floatMessage';

floatMessage.show({ content: 'Đã check-in “Thiết kế”', highlight: 'success', timeout: 5 });

const id = floatMessage.show({ content: 'Đang chờ mạng', closeButton: false });
floatMessage.dismiss(id);
floatMessage.dismissCategory('checkin');
floatMessage.clear(); // bỏ hết ngay, không hiệu ứng
```

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `content` | `string` | bắt buộc | Chỉ hiện dạng chữ; rỗng thì không hiện |
| `startEvent?` | `'action'` \| `'load'` | `'action'` | `action`: hiện ngay khi gọi (gọi sau khi lệnh xong). `load`: chờ trang tải xong |
| `timeout?` | số giây | `10` | Tự đóng; giá trị không dương về mặc định |
| `highlight?` | `false` \| `'success'` \| `'warning'` \| `'error'` \| `'info'` | `false` | Viền màu, icon và chữ đọc cho trình đọc màn hình |
| `location?` | `'top-right'` \| `'bottom-right'` \| `'top-center'` | `'top-right'` | Dưới 640px, `top-center` gộp vào chồng `top-right` |
| `order?` | 1–10 | `5` | Số lớn đứng trên; bằng nhau thì cái mới đứng trên |
| `category?` | `string` | `'default'` | Để đóng cả nhóm |
| `closeButton?` | `boolean` | `true` | Nút đóng trước khi hết giờ |
| `frosted?` | 0–100 | `30` | Độ đục của lớp nền |

Hành vi:

- `show` trả về mã để đóng sớm.
- Gọi lại cùng `content`, `category`, `location` khi đang hiện: không chồng thêm, đếm giờ lại.
- Trỏ, focus vào hoặc rời cửa sổ thì tạm dừng đếm giờ. Alt+T đưa focus tới vùng thông báo.
- Hết phiên đăng nhập thì mọi thông báo bị bỏ.
- Nằm trên hộp thoại, bảng trượt; bấm nút đóng không làm đóng chúng. Khi một thông báo xuất hiện sau hộp thoại,
  phím Esc đầu tiên đóng thông báo (cách xếp lớp của Radix).
- Trượt vào từ mép phải, ra về mép phải, 290ms (`top-center` trượt từ mép trên); trượt cả khi máy bật giảm chuyển động.
- Không có nút hành động: cần Hoàn tác thì dùng [Toast](#toast).

## Frosted blur

Thuộc tính `frosted?: boolean | number` của `Dialog`, `Drawer`; float message luôn có (`frosted?: number`). Số 0–100 là
**độ đục của lớp nền theo theme**, `true` là 30. Phần dưới bị nhòe 16px; trình duyệt không hỗ trợ thì nền đục hẳn.
`Dialog`, `Drawer` mặc định tắt.

```tsx
<Dialog frosted … />        // 30
<Drawer frosted={60} … />
```

Bề mặt khác: `const frost = frostProps(30)` (`shared/lib/frosted.ts`) rồi gắn `frost.className`, `frost.style`.

Ở mức 30, chữ vẫn đạt tương phản AA trên nền trang, khối `primary` và `danger`; **không đạt** khi phía sau là mảng
đen lớn (chế độ sáng) hoặc trắng lớn (chế độ tối). Nơi có nền như vậy thì tăng số.

## FooterNotice

`shared/ui/FooterNotice.tsx`, lệnh gọi ở `shared/lib/notice.ts`. **Chỉ dành cho xác nhận đã lưu** sau khi người dùng
bấm Save. Mỗi lúc một thông báo, nhấp nháy 2 lần, tự ẩn sau 3 giây.

```ts
useNotice.getState().show('Đã lưu feedback');
```

Không có thuộc tính; đã gắn sẵn ở thanh trạng thái.

## Button

`shared/ui/Button.tsx`. Nhận mọi thuộc tính của `<button>`, thêm:

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `variant?` | `'primary'` \| `'outline'` \| `'ghost'` \| `'danger'` \| `'icon'` | `'outline'` | Tối đa một `primary` mỗi toolbar, footer; `icon` phải có `aria-label` |
| `size?` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Cao 32, 40, 48px |
| `icon?` | `ReactNode` | | Nằm bên phải chữ; đang `loading` thì là vòng quay |
| `loading?` | `boolean` | `false` | Hiện vòng quay và khóa nút |
| `type?` | | `'button'` | |

## Icons

`shared/ui/icons.tsx`: icon Phosphor, mặc định 24px (đổi bằng class `size-*`), `aria-hidden`, có `data-icon`. Chỉ
import icon từ đây.

## Dialog

`shared/ui/Dialog.tsx`.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `open`, `onClose`, `title` | | bắt buộc | |
| `description?` | `string` | | |
| `actions` | 1–3 `DialogAction` | bắt buộc | Xếp từ phụ (trái) đến chính (phải) |
| `size?` | `'sm'` \| `'md'` \| `'lg'` \| `'xl'` | `'sm'` | `xl` (rộng 896px) cho hộp thoại hai cột |
| `dismissible?` | `boolean` | `true` | `false`: Esc, bấm ra ngoài không đóng |
| `frosted?` | `boolean` \| số | tắt | Xem [Frosted blur](#frosted-blur) |
| `children?` | `ReactNode` | | |

`DialogAction`: `label`, `onClick?`, `variant?`, `disabled?`, `loading?`, `autoFocus?`, `closeOnClick?` (mặc định `true`).

```tsx
<Dialog open={asking} onClose={close} title="Xóa?" actions={[{ label: 'Hủy' }, { label: 'Xóa', variant: 'danger', onClick: erase }]} />
```

## Drawer

`shared/ui/Drawer.tsx`.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `open`, `onClose`, `children` | | bắt buộc | |
| `side` | `'left'` \| `'right'` | bắt buộc | |
| `title` | `string` | bắt buộc | Tên cho trình đọc màn hình; tiêu đề nhìn thấy do nội dung tự vẽ |
| `footer?` | `ReactNode` | | Phần cố định ở đáy |
| `frosted?` | `boolean` \| số | tắt | |

## SidePanel

`shared/ui/SidePanel.tsx`: khung chi tiết bên phải (Chi tiết, Thêm mới, Lịch sử check-in, Việc lặp lại, Node mindmap).

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `open?` | `boolean` | `true` | |
| `onClose`, `children` | | bắt buộc | |
| `title` | `string` | bắt buộc | Tên cho trình đọc màn hình; tiêu đề nhìn thấy do nội dung tự vẽ |
| `footer?` | `ReactNode` | | Phần cố định ở đáy |
| `frosted?` | `boolean` \| số | tắt | Chỉ áp dụng khi là drawer |

Nằm trong `ModuleFrame` có vùng rộng từ `DOCK_MIN` (920px, `shared/layout/dock.ts`) thì ghim cạnh nội dung (320px; từ
`DOCK_WIDE` 1280px là 384px): không che, không giữ focus, `Esc` trong khung thì đóng. Còn lại, kể cả khi một view đang
toàn màn hình (`useFullView`, `shared/lib/fullView.ts`), là `Drawer` phải. Nơi gọi không cần biết đang ở chế độ nào.

Khi ghim, người dùng bấm được ra ngoài, nên nội dung có chữ chưa lưu phải đăng ký `useLeaveGuard(guard)`
(`shared/lib/leaveGuard.ts`): `guard(next)` trả `true` nếu giữ lại để hỏi, hỏi xong gọi `next`. Điều hướng trong
ứng dụng đi qua `leave(proceed)`; liên kết dùng `guardLink(event, proceed)`.

## Toast

`shared/ui/Toast.tsx`. Một thông báo **có nút hành động** ở góc dưới (hiện dùng cho Hoàn tác). Thông báo thường dùng
float message.

| Thuộc tính | Kiểu | Mặc định |
|---|---|---|
| `open`, `message`, `onClose` | | bắt buộc |
| `action?` | `{ label, onClick }` | |
| `duration?` | mili giây | `10000` |

## Tooltip

`shared/ui/Tooltip.tsx`: `content: string`, `children` (một phần tử nhận focus), `side?`
`'top'` \| `'bottom'` \| `'left'` \| `'right'` (mặc định `'top'`), `disabled?` (tạm không hiện nhãn, không dựng lại
nút; dùng khi có bảng khác đang mở cạnh nút). `content` rộng tối đa 320px, xuống dòng ở `\n`. Muốn hiện khi trỏ vào một
vùng bọc radio hoặc checkbox ẩn thì đặt quanh cả `<label>`, không quanh ô ẩn.

## PasswordInput

`shared/ui/PasswordInput.tsx`: ô mật khẩu có nút con mắt **trong** ô. Nhận mọi thuộc tính của `<input>` (trừ `type`,
`size`), thêm:

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `size?` | `'md'` \| `'lg'` | `'md'` | Cao 40px hoặc 48px chữ 16px |

Mặc định `maxLength` 200, không viết hoa tự động, không kiểm chính tả; `disabled` khóa cả con mắt. Đặt nhãn bằng
`id` + `<label htmlFor>` để tên nút con mắt không lẫn vào nhãn.

## DateInput

`shared/ui/DateInput.tsx`. Nhận thuộc tính của `<input>` (trừ `value`, `min`, `onChange`), thêm:

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `value` | `YYYY-MM-DD` | bắt buộc | |
| `onCommit` | `(value) => void` | bắt buộc | Chỉ nhận giá trị hợp lệ |
| `min?` | `YYYY-MM-DD` | `'2000-01-01'` | |
| `allowEmpty?` | `boolean` | `false` | Ô rỗng là hợp lệ (`onCommit('')`) |

## PercentSlider

`shared/ui/PercentSlider.tsx`: `value` (0–100), `label` (tên cho trình đọc màn hình), `onCommit(value)`,
`disabled?` (chỉ xem: không mở được thanh trượt).

## SegmentedControl

`shared/ui/SegmentedControl.tsx`: `label`, `value`, `options: { value, label }[]`, `onChange(value)`, `variant?` `'field'` (mặc định, trong form) \| `'toolbar'` (cao bằng `ToolbarButton`). Cả hai vẽ thành rãnh: mục đang chọn nền sáng nổi trên khung.

## Menu

`shared/ui/Menu.tsx`: menu thả xuống trên Radix DropdownMenu; mũi tên để di chuyển, `Esc`
đóng và trả focus về nút mở.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `label` | `string` | bắt buộc | Tên menu cho trình đọc màn hình |
| `trigger` | `ReactElement` | bắt buộc | Nút mở menu |
| `items` | `MenuItem[]` | bắt buộc | `id`, `label`, `icon?`, `tone?: 'danger'`, `disabled?`, `onSelect?` |
| `align?` | `'start'` \| `'end'` | `'start'` | Canh theo mép nút |
| `open?`, `onOpenChange?` | | | Điều khiển từ ngoài (ví dụ mở bằng chuột phải) |

Menu dùng cùng hộp thoại được vì các gói Radix cùng một đợt phát hành. Thêm gói Radix mới thì kiểm
`npm ls @radix-ui/react-dismissable-layer` chỉ có **một** phiên bản; lệch phiên bản làm trang khóa chuột sau khi
đóng hộp thoại.

## SaveStatus

`shared/ui/SaveStatus.tsx`: `read()` trả `{ state, dueAt }`, `subscribe(listener)` trả hàm bỏ đăng ký; hai hàm phải ổn
định. Hiện `Saved`, `Thay đổi chờ lưu (còn N giây)`, `Đang lưu…`, `Chưa lưu được`. Module đưa lên thanh trạng thái qua
`MODULE_STATUS` trong `app/App.tsx`.

## ToolbarButton

`shared/ui/ToolbarButton.tsx`: nút của thanh công cụ, cao 32px, bo 8px, có viền. Mọi nút hai bên thanh
công cụ của view dùng nút này; nút trong form, hộp thoại vẫn dùng `Button`.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `icon?` | `ReactNode` | | Icon bên phải chữ; không có chữ thì nút vuông, phải đặt `aria-label` |
| `tone?` | `'neutral'` \| `'primary'` | `'neutral'` | `primary` cho hành động chính (Lưu) |
| `loading?` | `boolean` | `false` | Đang xử lý: khóa nút |
| `count?` | `ReactNode` | | Số đứng sau chữ, cho hàng bộ lọc |
| `alert?` | `boolean` | `false` | Số cần chú ý: màu nguy hiểm |
| `aria-pressed?` | `boolean` | | Nút bật tắt: đang chọn thì có viền `primary` và nền `selected` |

Còn lại là thuộc tính của `<button>`.

## Tabs

`shared/ui/Tabs.tsx`, hàng tab dựng bằng liên kết (mở thẳng, Back và bàn phím hoạt động sẵn). Cần nằm trong router.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `label` | `string` | bắt buộc | Tên nhóm cho trình đọc màn hình |
| `items` | `{ to, label, active? }[]` | bắt buộc | Mỗi tab một URL; tab của URL đang mở được nhấn. Các tab chỉ khác query thì truyền `active` |
| `onSelect?` | `(to, event) => void` | | Gọi trước khi chuyển; `event.preventDefault()` để ở lại |
| `bare?` | `boolean` | `false` | Bỏ đường kẻ dưới, khi hàng tab nằm trong đầu trang |

## ToolbarTrack

`shared/ui/ToolbarTrack.tsx`: rãnh cho một nhóm `ToolbarButton` bật tắt. Nút bên trong tự đổi dáng thành mục của rãnh
(không viền, mục `aria-pressed` nổi lên) và giữ nguyên cách dùng. Khi chọn một trong vài giá trị của form thì dùng
`SegmentedControl`.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `label` | `string` | bắt buộc | Tên nhóm (`role="group"`) cho trình đọc màn hình |
| `children` | `ReactNode` | bắt buộc | Các `ToolbarButton` |

## TreeGuides

`shared/ui/TreeGuides.tsx`: đường chấm nối cây thư mục và nút `+`/`−`. Phần tử chứa phải `relative`; đường vẽ cao
hết phần tử đó nên nối liền giữa các dòng.

| Thuộc tính | Kiểu | Ý nghĩa |
|---|---|---|
| `depth`, `rails`, `last` | | Vị trí của dòng trong cây; danh sách phẳng lấy từ `treeGuides(depths)` (`shared/lib/treeGuides.ts`) |
| `open?` | `boolean` | Mục mở được: đang mở hay đóng; bỏ trống thì không có nút |
| `onToggle?` | `() => void` | Bấm `+`/`−` |
| `label?` | `string` | Tên mục, ghép vào "Mở nhánh …", "Đóng nhánh …" |
| `offset?` | `number` | Khoảng cách từ mép trái phần tử chứa, px |

## TreeRow, OutlineTree (module Dự án)

`modules/projects/components/`. `TreeRow`: một dòng cây (đường kẻ, `+`/`−`, nhãn cấp tùy chọn `badge`, nút tên), Gantt và
popup Dependency dùng chung; phần tử chứa phải `relative`. `revealOnFocus?`: focus bàn phím thì tên bị cắt hiện đủ (Gantt). `OutlineTree`: cả cây có mở đóng riêng; thuộc tính `tree`,
`rootIds`, `onPick`, `reveal?` (mở tới và tô sáng một mục), `disabledReason?`, `mark?`.

## DaysLeft (module Dự án)

`modules/projects/components/DaysLeft.tsx`, xuất qua `index.ts`: `end?`, `today`, `holidays` (`null` khi chưa tải),
`closed`. Ghi “Còn N ngày”, “Đến hạn hôm nay”, “Trễ N ngày” theo ngày làm việc; để trống khi không có hạn, mục đã đóng
hoặc chưa tải ngày lễ. Dùng ở Hôm nay và Báo cáo.

## EmptyState

`shared/ui/EmptyState.tsx`: `title`, `tone?` `'empty'` \| `'loading'` \| `'error'` (mặc định `'empty'`),
`description?`, `action?`.

## ColorSwatches

`shared/ui/ColorSwatches.tsx`: chọn một màu hoặc **Không màu** (radio, dùng được bằng phím).

| Thuộc tính | Kiểu | Ý nghĩa |
|---|---|---|
| `label` | `string` | Tên nhóm |
| `value` | `string \| null` | Màu đang chọn |
| `options` | `{ id, label, className }[]` | `className` là lớp nền của chấm, ví dụ `bg-mind-red` |
| `onChange` | `(id \| null) => void` | |

## PlusButton

`shared/ui/PlusButton.tsx`: nút **+** hiện khi trỏ vào vùng `group`; `tip`, `label`, `onClick`, `className?`.

## Khung Mindmap

`shared/mindmap/`, dùng chung cho Mindmap công việc và Free mindmap.

- `MindmapCanvas.tsx`: khung vẽ (bố cục cây, chuyển động, kéo thả, Căn node, Toàn màn hình). Module đưa vào dữ liệu qua
  `roots`, `childrenOf`, `content` và vẽ node bằng `card`; chi tiết ở kiểu `MindmapCanvasProps`. `rootDroppable`: node gốc cũng nhận thả. Khung nhìn lúc mở tính ở `readableViewport.ts` (không thu dưới 85%).
- `nodeParts.tsx`: `NodeTitle` (sửa tên tại chỗ), `BranchToggle`, `DetailButton`, `nodeBorder`.
- `SearchBox.tsx`: ô **Tìm node**; `search(query)` trả `{ id, name, detail?, badge? }[]`, `onPick(id)`.

## VersionFooter

`shared/ui/VersionFooter.tsx`, thanh trạng thái ở đáy: `info?`, `action?`, `badge?`, `notice?`, `status?` (đều `ReactNode`; `badge` là trạng thái đang bật, ví dụ khóa phạm vi).

## ResizeHandle

`shared/ui/ResizeHandle.tsx`: `label`, `value`, `min`, `max`, `step`, `resetValue`, `onChange(width)`, `onReset?`
(thay cho việc về `resetValue` khi bấm đúp), `className?`, `style?`. Nhớ độ rộng bằng `createStoredWidth(name, { min, max, initial })` (`shared/lib/storedWidth.ts`).

## ModuleFrame

`ModuleDefinition.RailItem?` (`shared/module.ts`): module thay liên kết trên cột icon bằng component riêng (ví dụ icon
Notes rê chuột hiện bảng folder); nhận `className` của mục và `onNavigate?`, nằm trong gói chính nên phải nhẹ. Menu trượt trên màn
hẹp vẫn dùng liên kết thường.

`shared/layout/ModuleFrame.tsx`, khung chung của mọi module. Header luôn có nút đổi theme, xoay vòng theo `THEMES` (`shared/theme.ts`).
Nội dung nằm trong `<main id={MAIN_ID}>`, đích của liên kết bỏ qua ở `app/App.tsx`; `heading` của mỗi màn chứa một `h1`.

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `title` | `string` | bắt buộc | Đầu thanh bên |
| `heading`, `children` | `ReactNode` | bắt buộc | Header trái, nội dung |
| `sidebar?` | `(onNavigate) => ReactNode` | | Gọi `onNavigate` sau khi chọn để đóng menu trượt |
| `sidebarResizable?` | `boolean` | `false` | Kéo được 160–256px; có nút ẩn, hiện thanh bên trên màn hình rộng (nhớ trên trình duyệt) |
| `sidebarSize?` | `SidebarSize` | `SIDEBAR_SIZE` | Khoảng độ rộng riêng của module: `{ useWidth, min, max, initial, step }`, `useWidth` tạo bằng `createStoredWidth`. Truyền hằng số (Notes: 200–480px). Chỉ dùng khi `sidebarResizable` |
| `tabs?` | `ReactNode` | | Hàng tab của module: cùng hàng tiêu đề; đầu trang hẹp hơn 900px thì xuống dòng riêng |
| `actions?`, `bottomNav?` | `ReactNode` | | Header phải; thanh dưới trên điện thoại |

Bên phải nội dung có sẵn một chỗ ghim cho `SidePanel`, cung cấp qua `DockContext` khi vùng module rộng từ 920px.

## NotFoundPage

`shared/layout/NotFoundPage.tsx`: không có thuộc tính.
