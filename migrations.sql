-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Types and Enums
create type user_role as enum ('ADMIN', 'INVITED');
create type segment_type as enum ('YOUNG', 'ADULT');
create type rsvp_status as enum ('PENDING', 'CONFIRMED', 'DECLINED');
create type content_status as enum ('PENDING', 'APPROVED', 'REJECTED');
create type chat_status as enum ('VISIBLE', 'HIDDEN', 'DELETED');

-- 2. Tables

-- Invites
create table invites (
  code text primary key,
  segment segment_type not null default 'YOUNG',
  is_used boolean default false,
  used_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- Profiles
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  segment segment_type,
  is_celiac boolean default false,
  avatar_url text,
  role user_role default 'INVITED',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RSVPs
create table rsvps (
  user_id uuid primary key references profiles(user_id) on delete cascade,
  status rsvp_status default 'PENDING',
  note text,
  updated_at timestamptz default now()
);

-- Table Assignments
create table table_assignments (
  user_id uuid primary key references profiles(user_id) on delete cascade,
  table_label text not null,
  updated_at timestamptz default now()
);

-- Photos
create table photos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(user_id) on delete cascade,
  storage_path text not null,
  status content_status default 'PENDING',
  created_at timestamptz default now()
);

-- Song Suggestions
create table song_suggestions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(user_id) on delete cascade,
  url text not null,
  comment text,
  status content_status default 'PENDING',
  created_at timestamptz default now()
);

-- Chat
create table chat_rooms (
  id serial primary key,
  name text not null
);

insert into chat_rooms (name) values ('General');

create table chat_messages (
  id uuid primary key default uuid_generate_v4(),
  room_id int references chat_rooms(id),
  user_id uuid references profiles(user_id) on delete cascade,
  text text not null,
  status chat_status default 'VISIBLE',
  created_at timestamptz default now()
);

-- Settings for bootstrapping
create table app_settings (
  key text primary key,
  value text
);

-- 3. Functions & Triggers

-- Trigger for updated_at
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language 'plpgsql';

create trigger update_profiles_updated_at before update on profiles
for each row execute procedure update_updated_at_column();

create trigger update_rsvps_updated_at before update on rsvps
for each row execute procedure update_updated_at_column();

create trigger update_table_assignments_updated_at before update on table_assignments
for each row execute procedure update_updated_at_column();

-- Helper for RLS
create or replace function is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from profiles
    where user_id = auth.uid() and role = 'ADMIN'
  );
end;
$$ language plpgsql security definer;

-- RPC: Claim Invite
create or replace function claim_invite_code(p_code text)
returns json
language plpgsql
security definer
as $$
declare
  v_invite invites%rowtype;
  v_user_id uuid := auth.uid();
  v_role user_role := 'INVITED';
begin
  -- Validate user
  if v_user_id is null then
    return json_build_object('success', false, 'error', 'Not authenticated');
  end if;

  -- Special case: Setup Admin
  if p_code = 'ADMIN-SETUP' then
    if exists (select 1 from profiles where role = 'ADMIN') then
        return json_build_object('success', false, 'error', 'Admin already exists');
    end if;
    
    insert into profiles (user_id, first_name, last_name, role, segment)
    values (v_user_id, 'Super', 'Admin', 'ADMIN', 'ADULT')
    on conflict (user_id) do update set role = 'ADMIN';
    
    return json_build_object('success', true, 'message', 'Admin created');
  end if;

  -- Validate invite
  select * into v_invite from invites where code = p_code;
  
  if not found then
    return json_build_object('success', false, 'error', 'Invalid code');
  end if;

  if v_invite.is_used then
    return json_build_object('success', false, 'error', 'Code already used');
  end if;

  -- Mark invite used
  update invites 
  set is_used = true, used_by = v_user_id 
  where code = p_code;

  -- Create/Update profile
  insert into profiles (user_id, segment, role)
  values (v_user_id, v_invite.segment, 'INVITED')
  on conflict (user_id) do update 
  set segment = excluded.segment;

  -- Create default RSVP entry
  insert into rsvps (user_id, status)
  values (v_user_id, 'PENDING')
  on conflict do nothing;

  return json_build_object('success', true);
end;
$$;

-- 4. RLS Policies

alter table invites enable row level security;
alter table profiles enable row level security;
alter table rsvps enable row level security;
alter table photos enable row level security;
alter table song_suggestions enable row level security;
alter table chat_messages enable row level security;
alter table table_assignments enable row level security;

-- Profiles: Self read/update, Admin read/update all
create policy "Users can view own profile" on profiles for select using (auth.uid() = user_id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = user_id);
create policy "Admins can view all profiles" on profiles for select using (is_admin());
create policy "Admins can update all profiles" on profiles for update using (is_admin());

-- RSVPs: Self read/update, Admin read all
create policy "Users manage own rsvp" on rsvps for all using (auth.uid() = user_id);
create policy "Admins view all rsvps" on rsvps for select using (is_admin());

-- Photos: Insert own, Read own+Approved, Admin all
create policy "Users upload photos" on photos for insert with check (auth.uid() = user_id);
create policy "Users view own photos" on photos for select using (auth.uid() = user_id);
create policy "Users view approved photos" on photos for select using (status = 'APPROVED');
create policy "Admins manage all photos" on photos for all using (is_admin());

-- Songs: Insert own, Read own+Approved, Admin all
create policy "Users suggest songs" on song_suggestions for insert with check (auth.uid() = user_id);
create policy "Users view own songs" on song_suggestions for select using (auth.uid() = user_id);
create policy "Users view approved songs" on song_suggestions for select using (status = 'APPROVED');
create policy "Admins manage all songs" on song_suggestions for all using (is_admin());

-- Chat: Insert own, Read visible, Admin all
create policy "Users post messages" on chat_messages for insert with check (auth.uid() = user_id);
create policy "Users view visible messages" on chat_messages for select using (status = 'VISIBLE');
create policy "Admins manage all messages" on chat_messages for all using (is_admin());

-- Table Assignments: Read own, Admin all
create policy "Users view own table" on table_assignments for select using (auth.uid() = user_id);
create policy "Admins manage tables" on table_assignments for all using (is_admin());

-- Invites: Only admin can read all/create, Users can't touch directly (handled via RPC)
create policy "Admins manage invites" on invites for all using (is_admin());
