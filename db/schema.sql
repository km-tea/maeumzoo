-- Neon의 SQL Editor에 전체를 붙여 넣고 한 번 실행하세요.
-- 이전 버전의 schema.sql을 이미 실행했다면, 아래 줄 앞의 -- 를 지우고 함께 실행하세요(기존 기록 삭제).
-- drop table if exists comments, cheers, cards, students, settings, classes cascade;

create table if not exists classes (
  id         serial primary key,
  school     text not null,
  grade      integer not null,
  class_no   integer not null,
  need       integer not null default 1,
  approve    boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school, grade, class_no)
);
create table if not exists students (
  id            serial primary key,
  class_id      integer not null references classes(id) on delete cascade,
  name          text not null,
  password_hash text not null,
  status        text not null default 'writing' check (status in ('writing','waiting','open')),
  fails         integer not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now(),
  unique (class_id, name)
);
create table if not exists cards (
  student_id  integer not null references students(id) on delete cascade,
  animal      text not null,
  a           text not null,
  b           text not null,
  custom_name text,
  drawing     text,
  created_at  timestamptz not null default now(),
  primary key (student_id, animal)
);
create table if not exists cheers (
  owner_id  integer not null references students(id) on delete cascade,
  sender_id integer not null references students(id) on delete cascade,
  kind      text not null,
  primary key (owner_id, sender_id)
);
create table if not exists comments (
  id        serial primary key,
  owner_id  integer not null references students(id) on delete cascade,
  sender_id integer not null references students(id) on delete cascade,
  body      text not null
);
