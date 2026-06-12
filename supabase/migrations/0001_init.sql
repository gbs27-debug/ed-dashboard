-- Executive Director dashboard: initial schema.
-- Run this in the Supabase SQL editor (or via the CLI) when you go live.
-- Mirrors src/data/types.ts. Every table has id, created_at, updated_at, and
-- row level security on from the start (blueprint section 9).
--
-- Roles model: a profiles table mirrors auth.users and carries the app role
-- (admin, member, viewer). Helper functions read that role for the policies.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type org_type as enum ('foundation','corporate','government','individual','partner');
create type contact_type as enum ('program officer','donor','board member','partner','other');
create type grant_stage as enum ('researching','contacted','in_conversation','drafting','submitted','awarded','declined','reporting');
create type interaction_type as enum ('email','call','meeting','note');
create type direction as enum ('outbound','inbound');
create type email_status as enum ('logged','queued','sent','opened','clicked','bounced');
create type task_status as enum ('open','done');
create type meeting_status as enum ('scheduled','held');
create type compliance_category as enum ('filing','registration','insurance','contract');
create type recurrence as enum ('annual','biennial','none');
create type user_role as enum ('admin','member','viewer');

-- ---------------------------------------------------------------------------
-- Profiles and role helpers
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null,
  role user_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function current_role_rank() returns int language sql stable as $$
  select case (select role from profiles where id = auth.uid())
    when 'admin' then 2 when 'member' then 1 when 'viewer' then 0 else -1 end;
$$;

create or replace function is_member() returns boolean language sql stable as $$
  select current_role_rank() >= 1;
$$;

create or replace function is_admin() returns boolean language sql stable as $$
  select current_role_rank() >= 2;
$$;

-- updated_at trigger
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  type org_type not null default 'foundation',
  focus_areas text[] not null default '{}',
  typical_grant_size_min numeric,
  typical_grant_size_max numeric,
  owner_id uuid references profiles(id),
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  email text,
  phone text,
  title text,
  organization_id uuid references organizations(id) on delete set null,
  contact_type contact_type not null default 'other',
  do_not_contact boolean not null default false,
  last_contacted_at timestamptz,
  tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Deduplicate on email (blueprint design fix 12). Nulls allowed and not unique.
create unique index contacts_email_unique on contacts (lower(email)) where email is not null;

create table grants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  title text not null,
  amount_requested numeric,
  amount_awarded numeric,
  stage grant_stage not null default 'researching',
  deadline date,
  report_due date,
  decision_expected date,
  restricted boolean not null default false,
  owner_id uuid references profiles(id),
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Money received. Added to the blueprint so raised-to-date and the lapsing rule
-- derive from real facts.
create table gifts (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references contacts(id) on delete set null,
  organization_id uuid references organizations(id) on delete set null,
  amount numeric not null,
  received_at date not null,
  campaign text,
  restricted boolean not null default false,
  acknowledgment_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table interactions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references contacts(id) on delete set null,
  organization_id uuid references organizations(id) on delete set null,
  grant_id uuid references grants(id) on delete set null,
  type interaction_type not null,
  direction direction not null default 'outbound',
  subject text,
  body_or_summary text,
  occurred_at timestamptz not null default now(),
  user_id uuid references profiles(id),
  email_status email_status,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Side effect: logging an outbound touch stamps the contact's last_contacted_at
-- in the same instant (blueprint section 6.3).
create or replace function stamp_last_contacted() returns trigger language plpgsql as $$
begin
  if new.contact_id is not null and new.direction = 'outbound' then
    update contacts set last_contacted_at = new.occurred_at, updated_at = now() where id = new.contact_id;
  end if;
  return new;
end; $$;
create trigger trg_stamp_last_contacted after insert on interactions
  for each row execute function stamp_last_contacted();

create table board_meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date date not null,
  agenda text,
  packet_url text,
  minutes_url text,
  status meeting_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_date date,
  status task_status not null default 'open',
  assigned_to uuid references profiles(id),
  related_grant_id uuid references grants(id) on delete set null,
  related_contact_id uuid references contacts(id) on delete set null,
  related_meeting_id uuid references board_meetings(id) on delete set null,
  reminder_offset_days int,
  snoozed_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table action_items (
  id uuid primary key default gen_random_uuid(),
  board_meeting_id uuid not null references board_meetings(id) on delete cascade,
  description text not null,
  owner_id uuid references profiles(id),
  due_date date,
  status task_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  target_metric text,
  current_value numeric,
  target_value numeric,
  period text,
  status text not null default 'on_track',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table kpis (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  value numeric,
  target numeric,
  unit text,
  period text,
  source_link text,
  last_updated_by uuid references profiles(id),
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table compliance_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category compliance_category not null,
  due_date date not null,
  recurrence recurrence not null default 'annual',
  reminder_offset_days int default 30,
  responsible_user_id uuid references profiles(id),
  status task_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text,
  body text,
  category text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  record_type text not null,
  record_id uuid not null,
  name text not null,
  url text not null,
  added_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cadence_settings (
  contact_type contact_type primary key,
  followup_days int not null
);

create table stage_config (
  stage grant_stage primary key,
  label text not null,
  "order" int not null,
  probability numeric not null default 0
);

create table audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  action text not null,
  table_name text not null,
  record_id uuid,
  "timestamp" timestamptz not null default now(),
  detail text
);

-- updated_at triggers on every table that has the column
do $$
declare t text;
begin
  foreach t in array array['organizations','contacts','grants','gifts','interactions','board_meetings','tasks','action_items','goals','kpis','compliance_items','email_templates','documents','profiles']
  loop
    execute format('create trigger trg_touch_%1$s before update on %1$s for each row execute function touch_updated_at();', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row level security. Viewers read, members edit, admins manage everything.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['organizations','contacts','grants','gifts','interactions','board_meetings','tasks','action_items','goals','kpis','compliance_items','email_templates','documents','cadence_settings','stage_config','audit_log','profiles']
  loop
    execute format('alter table %I enable row level security;', t);
    -- Everyone authenticated can read.
    execute format('create policy "%1$s_read" on %1$s for select using (auth.role() = ''authenticated'');', t);
  end loop;
end $$;

-- Members can write the operational tables.
do $$
declare t text;
begin
  foreach t in array array['organizations','contacts','grants','gifts','interactions','board_meetings','tasks','action_items','goals','kpis','compliance_items','email_templates','documents']
  loop
    execute format('create policy "%1$s_write" on %1$s for insert with check (is_member());', t);
    execute format('create policy "%1$s_update" on %1$s for update using (is_member());', t);
    -- Hard delete is admin only; app uses soft delete (is_active=false) by default.
    execute format('create policy "%1$s_delete" on %1$s for delete using (is_admin());', t);
  end loop;
end $$;

-- Config tables and audit log: admins write, audit is insert-only for members.
create policy "cadence_admin" on cadence_settings for all using (is_admin()) with check (is_admin());
create policy "stage_admin" on stage_config for all using (is_admin()) with check (is_admin());
create policy "audit_insert" on audit_log for insert with check (is_member());
create policy "profiles_self_update" on profiles for update using (id = auth.uid() or is_admin());
create policy "profiles_admin_insert" on profiles for insert with check (is_admin());

-- ---------------------------------------------------------------------------
-- Seed config (stages and cadence). Mirrors src/data/seed.ts.
-- ---------------------------------------------------------------------------
insert into stage_config (stage, label, "order", probability) values
  ('researching','Researching',1,0.05),
  ('contacted','Contacted',2,0.10),
  ('in_conversation','In Conversation',3,0.25),
  ('drafting','Application Drafting',4,0.40),
  ('submitted','Submitted',5,0.60),
  ('awarded','Awarded',6,1.00),
  ('declined','Declined',7,0.00),
  ('reporting','Reporting',8,1.00);

insert into cadence_settings (contact_type, followup_days) values
  ('program officer',14),('donor',30),('board member',90),('partner',45),('other',60);
