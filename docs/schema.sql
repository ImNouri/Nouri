-- Tables
create table if not exists pages (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz default now()
);

create table if not exists services (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references pages(id) on delete cascade,
  name        text not null,
  url         text not null,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

create table if not exists checks (
  id          bigserial primary key,
  service_id  uuid not null references services(id) on delete cascade,
  ok          boolean not null,
  status_code int,
  latency_ms  int,
  checked_at  timestamptz default now()
);

create index if not exists checks_service_time_idx
  on checks (service_id, checked_at desc);

-- RLS
alter table pages    enable row level security;
alter table services enable row level security;
alter table checks   enable row level security;

-- Pages: owner only
create policy "owners can insert their pages"
  on pages for insert with check (auth.uid() = owner_id);
create policy "owners can read their pages"
  on pages for select using (auth.uid() = owner_id);

-- Services: inherited ownership
create policy "owners can read services"
  on services for select using (
    exists (select 1 from public.pages p
            where p.id = services.page_id and p.owner_id = auth.uid()));
create policy "owners can insert services"
  on services for insert with check (
    exists (select 1 from public.pages p
            where p.id = services.page_id and p.owner_id = auth.uid()));
create policy "owners can update services"
  on services for update using (
    exists (select 1 from public.pages p
            where p.id = services.page_id and p.owner_id = auth.uid()));
create policy "owners can delete services"
  on services for delete using (
    exists (select 1 from public.pages p
            where p.id = services.page_id and p.owner_id = auth.uid()));

-- Checks: inherited two levels
create policy "owners can read checks"
  on checks for select using (
    exists (select 1 from public.services s
            join public.pages p on p.id = s.page_id
            where s.id = checks.service_id and p.owner_id = auth.uid()));
create policy "owners can insert checks"
  on checks for insert with check (
    exists (select 1 from public.services s
            join public.pages p on p.id = s.page_id
            where s.id = checks.service_id and p.owner_id = auth.uid()));

-- Public read for status pages
create policy "public can read pages"
  on pages for select to anon, authenticated using (true);
create policy "public can read services"
  on services for select to anon, authenticated using (true);
create policy "public can read checks"
  on checks for select to anon, authenticated using (true);
