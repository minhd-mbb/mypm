-- Bảng thử cho phép đo CPU. Chạy trong SQL Editor của Supabase; xóa bằng teardown.sql.
create table if not exists probe_items (
  id            integer primary key,
  type          text not null,
  parent_id     integer,
  sort_order    integer not null,
  name          text not null,
  description   text not null default '',
  start_date    date not null,
  end_date      date not null check (end_date >= start_date),
  status        text not null,
  urgent        boolean not null default false,
  code          text,
  no            integer,
  last_child_no integer,
  updated_at    timestamptz not null default now()
);

-- Bật RLS và không tạo policy: Data API của Supabase không đọc, ghi được bảng này.
alter table probe_items enable row level security;

-- 318 dòng giả, bằng số mục của dữ liệu mẫu.
insert into probe_items (id, type, parent_id, sort_order, name, start_date, end_date, status, no)
select n,
       'subtask',
       n / 4,
       n % 4,
       'Mục thử số ' || n || ': triển khai đăng ký tài khoản',
       date '2026-09-01' + (n % 60),
       date '2026-09-01' + (n % 60) + 5,
       (array['todo', 'in_progress', 'done', 'cancelled', 'pending'])[1 + n % 5],
       n % 4 + 1
from generate_series(1, 318) as n
on conflict (id) do nothing;

select count(*) as so_dong from probe_items;
