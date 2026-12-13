# Thiết kế: Dependency (phụ thuộc giữa các mục)

Ngày 2026-12-13. Trạng thái: Chủ dự án đã duyệt.

## Mục đích

Nối hai mục cùng cấp theo thứ tự trước, sau: mục trước kết thúc thì mục sau mới được thực hiện, và ngày bắt đầu của
mục sau đi theo ngày kết thúc của mục trước.

## Đã chốt với chủ dự án

- Mỗi mục có tối đa **một mục trước và một mục sau**, nối được thành chuỗi A → B → C.
- Mục trước **Done hoặc Cancelled** thì mục sau mới được chuyển sang In Progress, Done.
- Gantt **vẽ mũi tên** giữa hai thanh.

## Luật

1. **Nối được:** hai mục cùng cấp (Project–Project, Epic–Epic, Task–Task, Subtask–Subtask; Space không nối), kể cả
   khác cha. Không nối thành vòng, kể cả vòng đi qua cấp cha (Epic X → Epic Y thì một Task của Y không nối ngược
   về Task của X). Cũng không nối, không sửa ngày nếu kết quả làm hai kết nối ở hai cấp đòi hai ngày bắt đầu khác
   nhau, và không chuyển cha nếu làm các kết nối thành vòng (bổ sung sau review).
2. **Ngày:** ngày bắt đầu mục sau = ngày kết thúc mục trước. Mỗi khi ngày kết thúc mục trước đổi (sửa, kéo trên
   Gantt, đổi từ cấp con), mục sau **dời cả nhánh, giữ số ngày**, rồi lan tiếp theo chuỗi. Hoàn tác trả lại cả nhánh.
3. **Lúc nối:** mục sau dời ngay. Mục trước phải có ngày kết thúc; mục sau chưa có ngày thì nhận một ngày.
4. **Chặn ngày:** không sửa hoặc kéo được ngày bắt đầu của mục sau, không đặt cấp con của nó bắt đầu sớm hơn. Vẫn
   đổi được số ngày và ngày kết thúc. Cố sửa thì báo float message, ví dụ "Ngày bắt đầu do *A* quyết định. Hãy sửa
   ngày kết thúc của *A*."
5. **Chặn trạng thái:** khi mục trước chưa Done hoặc Cancelled, mục sau **và mọi cấp con của nó** không chuyển được
   sang In Progress, Done. To Do, Hold, Cancelled vẫn đổi được. Áp dụng ở mọi nơi đổi trạng thái (Chi tiết, Danh
   sách, Kanban, Mindmap, Excel, Today) và kiểm lại ở máy chủ.
6. **Không nối được** khi mục sau đã In Progress hoặc Done mà mục trước chưa xong.
7. Mục trước mở lại sau khi mục sau đã làm: giữ nguyên mục sau, chỉ chặn lần chuyển trạng thái tiếp theo.
8. **Bỏ kết nối** ở màn Chi tiết; ngày giữ nguyên. Xóa một mục thì kết nối của nó mất. Chuyển cha thì kết nối giữ.
9. **Quyền:** nối, bỏ nối cần quyền sửa cả hai mục. Đổi ngày mục trước mà không có quyền sửa mục sau thì thay đổi bị
   từ chối, có báo lý do (giữ nguyên mô hình quyền hiện nay). Lý do không nêu tên mục người gửi không được xem.

## Giao diện

Nút **Dependency** trên thanh công cụ của Danh sách và Gantt mở popup:

```
┌ Dependency ────────────────────────────────────────────── ✕ ┐
│ [ Tìm node… (Enter)            ] │  Node 1 (trước)          │
│ − PROJECT Cổng khách hàng        │  ┌ TASK Khảo sát    ✕ ┐  │
│ └ − EPIC Đăng ký tài khoản       │  └ 03/10 – 11/10     ┘  │
│   ├ + TASK Khảo sát      ◀ 1     │          ↓              │
│   └ + TASK Lập kế hoạch          │  Node 2 (sau)            │
│ …                                │  ┌ (chọn trong cây)  ┐   │
│                                  │  [ĐẢO THỨ TỰ] [KẾT NỐI]  │
└──────────────────────────────────────────────────────────────┘
```

- Cây hiện mọi mục người dùng được xem (theo lock nếu đang lock), nên nối được giữa các Project.
- Enter trong ô tìm: mở tới mục khớp đầu tiên, cuộn tới và tô sáng; Enter tiếp đi mục khớp kế. Không phân biệt dấu.
- Chọn Node 1 xong, mục khác cấp, hoặc đã đủ kết nối ở phía đó, bị làm mờ kèm lý do.
- Trước khi bấm Kết nối, popup ghi ngày mới của Node 2. Không nối được thì ghi lý do cạnh nút.
- Điện thoại: hai phần xếp trên, dưới.

Màn Chi tiết của mục có kết nối hiện "Sau: *tên*" và "Trước: *tên*" (bấm để mở), kèm nút Bỏ kết nối. Mục người xem
không có quyền thì hiện "Một mục bạn không được xem".

Gantt vẽ mũi tên từ cuối thanh trước tới đầu thanh sau khi cả hai dòng đang hiện.

## Component cây dùng chung

Trong `modules/projects/components/` (cần nhãn cấp của module nên không đặt ở `shared/`):

- `TreeRow`: một dòng cây (đường kẻ, dấu `+`/`−`, chỗ cho nút phía trước, nhãn cấp tùy chọn, tên). Lấy từ ô Tên
  của Gantt; Gantt dùng lại, không đổi hình thức.
- `OutlineTree`: cả cây gồm nhiều `TreeRow`, chọn một mục, tô sáng kết quả tìm. Popup dùng.

## Cách làm

| Cách lưu kết nối | Được | Mất |
|---|---|---|
| A. Cột `items.predecessor_id`, duy nhất (chọn) | "Một trước, một sau" do database bảo đảm; đi chung đường ghi, tải, hoàn tác sẵn có | Muốn nhiều mục trước thì phải đổi cấu trúc |
| B. Bảng `item_links` | Mở rộng được thành nhiều kết nối | Thêm API, đồng bộ và hoàn tác riêng |

Luật nằm trong `domain/dependency.ts` (hàm thuần, web và API dùng chung). Web tính việc dời ngày rồi gửi cùng gói
thay đổi; API kiểm lại sau khi ghi, trong cùng transaction, sai thì từ chối cả gói.

## Database và Cloudflare

- Migration 0017: thêm `predecessor_id` (khóa ngoại, xóa mục thì về `null`, duy nhất). Chủ dự án migrate Supabase
  trước khi push.
- Không thêm thư viện, không thêm subrequest ngoài database; dữ liệu trang tải thêm một trường mỗi mục.
- Gói đổi cha, ngày, trạng thái hoặc kết nối: thêm một truy vấn kiểm có kết nối; khi đã có kết nối thì khóa
  (`pg_advisory_xact_lock`) và đọc cả bảng `items` trước và sau khi ghi. Đổi tên, mô tả không đọc thêm.
- **Rủi ro:** việc đọc cả bảng tốn CPU theo số mục, chưa đo trên Workers gói Free (10 ms). Nhiều nghìn mục có thể gây
  lỗi 1102; khi đó chuyển sang chỉ tải các nhánh có kết nối.

## Ngoài phạm vi

Loại phụ thuộc khác (bắt đầu–bắt đầu, độ trễ), nhiều mục trước, kéo thả trên Gantt để nối, đường găng.
