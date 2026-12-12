truncate table tasks;

create table users(
    id uuid primary key default uuid_generate_v4(),
    name varchar(100) not null,
    email varchar(255) unique not null,
    password_hash TEXT not null,
    created_at TIMESTAMPTZ not null default now()
);

alter table tasks
add column user_id uuid not null references users(id) on delete cascade;

create index idx_tasks_user_id on tasks(user_id);
