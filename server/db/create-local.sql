-- Tạo tài khoản và database của MyPM trên PostgreSQL local. Chạy bằng tài khoản quản trị:
--   psql -h 127.0.0.1 -U postgres -d postgres -f server/db/create-local.sql
-- Chỉ tạo role `mypm`, database `mypm`, `mypm_test`; không sửa hay xóa gì khác. Chạy lại được.
\set ON_ERROR_STOP on
\encoding UTF8

select 'create role mypm login'
where not exists (select 1 from pg_roles where rolname = 'mypm') \gexec

-- Hỏi mật khẩu cho role mypm; mật khẩu không nằm trong file hay lịch sử lệnh.
\password mypm

select 'create database mypm owner mypm template template0 encoding ''UTF8'' locale ''C'''
where not exists (select 1 from pg_database where datname = 'mypm') \gexec

select 'create database mypm_test owner mypm template template0 encoding ''UTF8'' locale ''C'''
where not exists (select 1 from pg_database where datname = 'mypm_test') \gexec

select datname as database_da_co from pg_database where datname in ('mypm', 'mypm_test') order by 1;
