CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

create table tasks(
    id uuid primary key default uuid_generate_v4(),
    title varchar(255) not null,
    description text not null default '',
    status varchar(20) not null default 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'REVIEW', 'DONE')), 
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    due_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);