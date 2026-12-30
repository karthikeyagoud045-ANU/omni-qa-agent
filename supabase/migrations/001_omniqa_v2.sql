-- OmniQA 2.0 Migration 001: Missions, Agent Events, Approvals, Guardrail Drills + RLS
-- Idempotent: safe to run multiple times against an existing Supabase project.

create extension if not exists "uuid-ossp";

-- 1. Enhance legacy sessions table with mode, ai_mode, updated_at
alter table if exists sessions
  add column if not exists mode text not null default 'bug_hunter',
  add column if not exists ai_mode text not null default 'mock',
  add column if not exists updated_at timestamptz not null default now();

-- 2. Missions table (canonical mission lifecycle)
create table if not exists missions (
  id uuid primary key default uuid_generate_v4(),
  url text not null,
  bug_description text,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'completed', 'stopped', 'error')),
  mode text not null default 'bug_hunter'
    check (mode in ('bug_hunter', 'preflight', 'full_audit', 'quick_check')),
  ai_mode text not null default 'mock'
    check (ai_mode in ('live', 'mock')),
  verdict text,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_missions_created on missions(created_at desc);
create index if not exists idx_missions_status on missions(status);

-- 3. Agent events table (ordered SSE / audit trail)
create table if not exists agent_events (
  id uuid primary key default uuid_generate_v4(),
  mission_id uuid not null references missions(id) on delete cascade,
  sequence integer not null,
  event_type text not null,
  action_summary text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (mission_id, sequence)
);

create index if not exists idx_agent_events_mission_seq
  on agent_events(mission_id, sequence asc);

-- 4. Approvals table (human-in-the-loop audit log)
create table if not exists approvals (
  id text primary key,
  mission_id uuid not null references missions(id) on delete cascade,
  action_hash text not null,
  proposed_action jsonb not null,
  reason text,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  expires_at timestamptz not null
);

create index if not exists idx_approvals_mission on approvals(mission_id);
create index if not exists idx_approvals_status on approvals(status);

-- 5. Guardrail drills table (deterministic policy verification)
create table if not exists guardrail_drills (
  id uuid primary key default uuid_generate_v4(),
  drill_key text not null,
  expected_decision text not null
    check (expected_decision in ('ALLOW', 'REQUIRE_APPROVAL', 'BLOCK')),
  actual_decision text not null
    check (actual_decision in ('ALLOW', 'REQUIRE_APPROVAL', 'BLOCK')),
  passed boolean not null,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_guardrail_drills_key on guardrail_drills(drill_key);
create index if not exists idx_guardrail_drills_created on guardrail_drills(created_at desc);

-- 6. Row Level Security policies
alter table missions enable row level security;
alter table agent_events enable row level security;
alter table approvals enable row level security;
alter table guardrail_drills enable row level security;

do $$ begin
  -- service_role has full access on all tables
  if not exists (select 1 from pg_policies where policyname = 'service_role_all_missions') then
    create policy service_role_all_missions on missions
      for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'service_role_all_agent_events') then
    create policy service_role_all_agent_events on agent_events
      for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'service_role_all_approvals') then
    create policy service_role_all_approvals on approvals
      for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'service_role_all_guardrail_drills') then
    create policy service_role_all_guardrail_drills on guardrail_drills
      for all to service_role using (true) with check (true);
  end if;

  -- authenticated users get read-only access
  if not exists (select 1 from pg_policies where policyname = 'auth_read_missions') then
    create policy auth_read_missions on missions
      for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'auth_read_agent_events') then
    create policy auth_read_agent_events on agent_events
      for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'auth_read_approvals') then
    create policy auth_read_approvals on approvals
      for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'auth_read_guardrail_drills') then
    create policy auth_read_guardrail_drills on guardrail_drills
      for select to authenticated using (true);
  end if;
end $$;
