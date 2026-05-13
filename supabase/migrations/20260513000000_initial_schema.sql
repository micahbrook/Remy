-- Users table (extends Supabase auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  household_size integer not null default 1,
  household_type text not null default 'single',
  dietary_restrictions text[] not null default '{}',
  primary_goal text not null default 'save_money',
  weekly_budget numeric,
  onboarding_complete boolean not null default false,
  subscription_tier text not null default 'free',
  created_at timestamptz not null default now()
);

-- Pantry items
create table if not exists public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  brand text,
  quantity numeric not null default 1,
  unit text not null default 'count',
  fill_level integer not null default 100,
  category text not null default 'other',
  last_scanned_at timestamptz,
  estimated_depletion_date timestamptz,
  image_url text,
  created_at timestamptz not null default now()
);

-- Conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null default 'New conversation',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Scan sessions
create table if not exists public.scan_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  image_urls text[] not null default '{}',
  items_identified jsonb not null default '[]'::jsonb,
  items_confirmed integer not null default 0,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_pantry_items_user_id on public.pantry_items(user_id);
create index if not exists idx_pantry_items_category on public.pantry_items(user_id, category);
create index if not exists idx_conversations_user_id on public.conversations(user_id);
create index if not exists idx_scan_sessions_user_id on public.scan_sessions(user_id);

-- Row Level Security
alter table public.users enable row level security;
alter table public.pantry_items enable row level security;
alter table public.conversations enable row level security;
alter table public.scan_sessions enable row level security;

-- Users: can read/update own row
create policy "Users can view own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.users for insert
  with check (auth.uid() = id);

-- Pantry items: full CRUD on own items
create policy "Users can view own pantry items"
  on public.pantry_items for select
  using (auth.uid() = user_id);

create policy "Users can insert own pantry items"
  on public.pantry_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update own pantry items"
  on public.pantry_items for update
  using (auth.uid() = user_id);

create policy "Users can delete own pantry items"
  on public.pantry_items for delete
  using (auth.uid() = user_id);

-- Conversations: full CRUD on own conversations
create policy "Users can view own conversations"
  on public.conversations for select
  using (auth.uid() = user_id);

create policy "Users can insert own conversations"
  on public.conversations for insert
  with check (auth.uid() = user_id);

create policy "Users can update own conversations"
  on public.conversations for update
  using (auth.uid() = user_id);

create policy "Users can delete own conversations"
  on public.conversations for delete
  using (auth.uid() = user_id);

-- Scan sessions: read/insert own sessions
create policy "Users can view own scan sessions"
  on public.scan_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own scan sessions"
  on public.scan_sessions for insert
  with check (auth.uid() = user_id);
