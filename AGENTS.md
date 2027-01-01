# AGENTS — MyPM

Hướng dẫn cho mọi người và mọi AI agent làm việc trên repo này.

MyPM là super app phục vụ nhu cầu cá nhân của chủ dự án. Chức năng đầu tiên là quản lý dự án
(Space → Project → Epic → Task → Subtask).

## 1. Đọc gì trước khi làm

| File | Nội dung | Khi nào đọc |
|---|---|---|
| [QUY_TRINH_PHAT_TRIEN.md](QUY_TRINH_PHAT_TRIEN.md) | **Thứ tự** làm việc, 9 bước bắt buộc | Mọi thay đổi |
| [CODING_STANDARD_AI.md](CODING_STANDARD_AI.md) | Quy tắc lập trình và an toàn thông tin | Trước khi viết code |
| [CLOUD_FLARE.md](CLOUD_FLARE.md) | Giữ trong giới hạn Cloudflare gói Free | Trước khi viết API hoặc cấu hình triển khai |
| [UI-DESIGN.md](UI-DESIGN.md) | Quy tắc giao diện, nguồn tham chiếu duy nhất về thiết kế | Trước khi sửa giao diện |
| [docs/COMPONENTS.md](docs/COMPONENTS.md) | Thuộc tính, cách gọi các component dùng chung | Trước khi dùng, thêm hoặc đổi component |
| [brd/BRD_myPM.md](brd/BRD_myPM.md) | Yêu cầu nghiệp vụ | Trước khi làm hoặc đổi chức năng |
| [TRACEABILITY.md](TRACEABILITY.md) | Yêu cầu nào đã làm, nằm ở đâu | Bước 3 của quy trình |
| [CHANGE_LOGS.md](CHANGE_LOGS.md) | Thay đổi theo ngày | Để nắm tình hình gần nhất |

`AGENTS.md` quy định cách làm từng phần; `QUY_TRINH_PHAT_TRIEN.md` quy định thứ tự.

## Superpowers — bắt buộc mỗi khi code

Mọi thay đổi mã nguồn (tính năng, sửa lỗi, refactor, đổi hành vi) phải làm theo framework
[Superpowers](https://github.com/obra/superpowers) (plugin `superpowers`, đối chiếu bản 7.0.2),
**trừ khi chủ dự án ghi rõ "bỏ qua superpowers"** trong yêu cầu. Việc bỏ qua chỉ áp dụng cho yêu
cầu đó.

**Trước khi làm:** gọi skill `superpowers:using-superpowers` và các skill phù hợp. Nếu phiên làm
việc không có các skill này, **dừng và báo chủ dự án** (cần bật plugin, mở phiên mới); không tự
coi như đã làm theo.

| Tình huống | Skill |
|---|---|
| Tính năng mới, đổi hành vi | `brainstorming` → `writing-plans` → `executing-plans` |
| Viết bất kỳ mã tính năng hoặc sửa lỗi | `test-driven-development` |
| Lỗi, test hỏng, hành vi lạ | `systematic-debugging` |
| Trước khi báo xong | `verification-before-completion` |
| Sau khi làm xong, trước khi gộp | `requesting-code-review`, `receiving-code-review` |
| Kết thúc nhánh | `finishing-a-development-branch` |

**Điều chỉnh cho MyPM** (ưu tiên hơn nội dung skill; thứ tự ưu tiên: yêu cầu của chủ dự án →
file này và quy trình → skill):

- Không build khi chủ dự án chưa duyệt tài liệu thiết kế.
- Spec ở `docs/superpowers/specs/`, kế hoạch ở `docs/superpowers/plans/`, viết tiếng Việt.
- **Chỉ commit, push khi chủ dự án yêu cầu**, kể cả bước commit mà skill hướng dẫn.
- Làm thẳng trên nhánh `main` (chủ dự án là người code duy nhất, chốt ngày 2026-12-01), không tạo nhánh tính
  năng hay git worktree. Push `main` là phát hành lên production (Cloudflare tự build), nên chỉ commit khi đã
  kiểm chứng; thay đổi cần migration phải nói rõ để chủ dự án migrate Supabase trước khi push.
- Thực thi kế hoạch trong phiên (`executing-plans`). Tác vụ phức tạp (nhiều lớp, đụng bảo mật, dữ
  liệu) thì AI **chủ động đề xuất** dùng subagent, ví dụ review độc lập; việc đơn giản như sửa giao
  diện hoặc tính năng nhỏ thì không cần đề xuất. Chỉ dùng subagent khi chủ dự án đồng ý.
- Các quy tắc khác trong repo (bảo mật, giao diện, component, thư viện mới, repo công khai) vẫn áp
  dụng.

## 2. Tư duy thiết kế: dựng sẵn và tái sử dụng

Khi thích hợp, dựng sẵn một đối tượng dùng lại được (component, quy tắc nghiệp vụ, kiểu dữ liệu,
hàm tiện ích, token, mẫu dữ liệu) thay vì viết riêng cho từng màn hình.

- Tìm cái đã có trước; mở rộng bằng tham số trước khi tạo cái mới.
- **Nút** (chốt 2027-01-01, thay dạng viên thuốc ngày 2026-12-13): bo 8px, chữ thường đầu câu, nút thường có viền, nút
  chính nền đậm, **icon bên phải chữ**. Nhóm chọn một trong vài cách xem đặt trong rãnh (`ToolbarTrack`,
  `SegmentedControl`). Dùng `Button`, `ToolbarButton`; chi tiết ở [UI-DESIGN.md](UI-DESIGN.md) mục 5.
- **Icon**: chỉ dùng [Phosphor](https://phosphoricons.com) (`@phosphor-icons/react`), import qua
  `src/shared/ui/icons.tsx`; cần icon mới thì thêm vào file đó.
- Component giao diện: theo [UI-DESIGN.md](UI-DESIGN.md) mục 5. **Cần component chưa có trong bộ
  thì phải thảo luận với chủ dự án trước khi dựng**, gồm lý do và các tùy chọn chuẩn bị sẵn cho
  tình huống sau này.
- "Thích hợp" nghĩa là đã dùng từ hai nơi, hoặc đã thấy rõ sẽ dùng lại trong BRD. Chưa thấy rõ thì
  giữ đơn giản; không dựng tùy chọn chỉ để phòng xa.

**Thông báo:** chức năng có hiển thị thông báo phải dùng **float message** (`floatMessage.show`) với
`timeout: 5` giây. Riêng xác nhận đã lưu (sau khi bấm Save) dùng `FooterNotice` ở thanh trạng thái. Thanh Hoàn tác
(có nút hành động), lỗi cạnh ô nhập và trạng thái đang lưu giữ cách hiện riêng.

Thêm component dùng chung hoặc đổi thuộc tính thì cập nhật [docs/COMPONENTS.md](docs/COMPONENTS.md) trong cùng thay đổi.

## 3. Giai đoạn hiện tại

Web chạy trên máy, lưu qua API vào **PostgreSQL local hoặc Supabase** (biến `DB_TARGET`), dữ liệu vẫn là dữ
liệu giả lập. Cấu hình và lệnh: [docs/DATABASE_LOCAL.md](docs/DATABASE_LOCAL.md),
[docs/DATABASE_SUPABASE.md](docs/DATABASE_SUPABASE.md); quy tắc ghi: [docs/DATA_WRITE_POLICY.md](docs/DATA_WRITE_POLICY.md).

Supabase là database production: agent **không chạy lệnh ghi** lên đó (`db:migrate`, `db:seed`, `user`), không
nới chốt cấm `--reset`, `rollback`.

Đưa lên Cloudflare: [docs/DEPLOY_CLOUDFLARE.md](docs/DEPLOY_CLOUDFLARE.md). Agent chỉ chạy lệnh tác động tới
Cloudflare (`npm run deploy`, `wrangler login`, `cert`, `hyperdrive`, `secret`, `rollback`) khi chủ dự án đồng ý
từng lần.

| Giai đoạn | Nội dung |
|---|---|
| 1 | Web tĩnh, dữ liệu giả lập lưu trong localStorage (đã xong) |
| 2 | PostgreSQL local và API (đã xong) |
| 3 (hiện tại) | Production: Supabase và Cloudflare (đã phát hành) |
| Sau đó | Ứng dụng Android |

## 4. Ràng buộc nền tảng

- **Supabase** chỉ dùng để lưu trữ và truy vấn Postgres. Không dùng Auth, RLS để phân quyền,
  Realtime, Storage. Vì không viết policy RLS, phải khóa Data API của Supabase.
- **Cloudflare** (gói Free) dùng để host web, chạy API trên Workers và nối tới Supabase qua
  **Hyperdrive** (chốt ngày 2026-11-28, vì Workers không nối thẳng được: chứng thư pooler thuộc CA
  riêng). Hyperdrive phải **tắt bộ đệm**. Không dùng Access hay dịch vụ khác của Cloudflare nếu chủ dự
  án chưa đồng ý.
- **Mã API và cấu hình triển khai** phải theo [CLOUD_FLARE.md](CLOUD_FLARE.md): nêu đánh giá giới hạn
  CPU, bộ nhớ, subrequest và kết nối như file đó yêu cầu. Chỗ file đó khác với quy tắc trong repo (ví
  dụ gợi ý Supabase Auth hoặc Next.js) thì quy tắc trong repo thắng, cho tới khi chủ dự án quyết khác.
- **Module hoặc tính năng mới** phải thảo luận trước: Cloudflare gói Free hỗ trợ đến mức nào,
  giới hạn gì, phương án thay thế.
- **Thư viện mới** phải nêu lý do và được đồng ý trước khi thêm.

## 5. Công nghệ và cấu trúc

React, TypeScript (strict), Vite, React Router, Tailwind CSS, Radix UI, Phosphor Icons, Zustand,
FullCalendar, React Flow, Vitest, React Testing Library. Gantt và bảng danh sách tự viết. API: Hono, Drizzle, postgres, zod; chạy trên Node ở máy,
trên Cloudflare Workers khi đưa lên mạng.

| Thư mục | Nội dung |
|---|---|
| `src/app/` | Khởi động, router, danh sách module |
| `src/shared/` | Dùng chung: `ui/` component, `layout/` khung, `lib/` tiện ích, `styles/` token |
| `src/modules/<id>/` | Một module: `index.ts` (cửa công khai), `domain/`, `store/`, `sync/` (gọi API), `components/`, `views/` |
| `server/` | API (`app.ts`, `read/`, `write/`), database (`db/`, `migrations/`) |
| `docs/` | Tài liệu vận hành, thiết kế, kế hoạch |
| `brd/` | BRD |
| `scripts/` | Script hỗ trợ |

Lệnh: `npm run dev` (web http://localhost:5173 và API cổng 8787), `npm test`, `npm run test:watch`,
`npm run test:db`, `npm run build`, `npm run preview`, `npm run db:generate`, `npm run db:migrate`,
`npm run db:rollback`, `npm run db:seed`, `npm run version:stamp`.

Agent không đọc, không in `.env.local`. Test database chỉ chạy trên database local có tên kết thúc
`_test`.

Quy tắc kiến trúc:

- URL dạng `/<module>/<chức năng>`.
- Quy tắc nghiệp vụ đặt trong `domain/` của module, không viết trong component.
- Giao diện không đọc ghi localStorage hay gọi API trực tiếp; đi qua `store/`.
- `server/` chỉ import từ `src/` phần `domain/`. Mã mà `server/app.ts` dùng phải chạy được trên cả
  Node và Workers.
- Module chỉ dùng module khác qua `index.ts`; `shared/` không phụ thuộc module.
- An toàn thông tin: theo `CODING_STANDARD_AI.md` mục 6.

## 6. Change log

Sau mỗi yêu cầu làm thay đổi mã, schema, cấu hình hoặc tài liệu, thêm mục vào
[CHANGE_LOGS.md](CHANGE_LOGS.md). Yêu cầu chỉ đọc, không đổi gì thì không cần.

- Tìm tiêu đề ngày hôm nay (`## yyyy-mm-dd`, ngày thực tế). Chưa có thì tạo ở **đầu** file,
  ngay dưới phần giới thiệu.
- Thêm gạch đầu dòng mới dưới ngày đó. Không viết lại, gộp hay xóa dòng đã có.
- Mỗi dòng ngắn gọn: đổi gì và vì sao nếu không hiển nhiên; ghi đường dẫn file khi hữu ích,
  ghi mã `REQ-...` nếu có.
- Viết bằng tiếng Việt.
- Khi file quá dài để đọc nhanh (khoảng 300 dòng), chuyển các tháng cũ sang
  `docs/changelog/CHANGE_LOGS_yyyy-mm.md`.

## 7. Traceability

Mỗi yêu cầu chức năng có một dòng trong [TRACEABILITY.md](TRACEABILITY.md), mã `REQ-yyyymmdd-nn`.
Cập nhật trạng thái tại chỗ. Ô không áp dụng ghi `N/A – lý do`, không bỏ trống.
Sửa chính tả hoặc chỉnh câu chữ tài liệu không cần dòng riêng, chỉ ghi change log.

## 8. Repo công khai

Repo trên GitHub ở chế độ công khai. Không đưa vào repo:

- Secret (`.env*`, API key, token, chuỗi kết nối).
- Dữ liệu thật: file dump, file xuất dữ liệu, thông tin cá nhân. Chỉ dùng dữ liệu giả lập.
- Nội dung thuộc tổ chức khác: địa chỉ nội bộ, tài liệu, thương hiệu, font không có giấy phép.

## 9. Version stamp

Số phiên bản hiển thị ở đáy ứng dụng (`src/shared/ui/VersionFooter.tsx`), đọc từ `version.json`
ở gốc repo: `{ "build": "yymmdd.hhmm" }` (ngày giờ thực tế, 24 giờ; ví dụ `260817.1748`).

- Sau mỗi yêu cầu **làm thay đổi ứng dụng** (mã, giao diện, cấu hình build, schema), chạy
  `npm run version:stamp` và đưa `version.json` vào cùng thay đổi.
- Yêu cầu chỉ sửa tài liệu thì không đổi stamp.
- Không sửa tay; giữ tên trường `build`.
- Áp dụng cho mọi người và mọi agent.

## 10. Git

- Chỉ commit hoặc push khi chủ dự án yêu cầu.
- Commit theo dạng `type(scope): mô tả`, nhắc mã `REQ-...` nếu có.
- Trước khi commit, xem lại diff theo mục 8.

## 11. Thiết kế

Theo [UI-DESIGN.md](UI-DESIGN.md).
