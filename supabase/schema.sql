-- Learning Garage: shared backend schema (Supabase / Postgres).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- Safe to re-run: every statement is idempotent.
--
-- Privacy by design (child-safety overlay, COPPA):
--   * Only a parent/guardian has an account. Children never sign in and have no email.
--   * A child is a display name (optional first name or nickname), an emoji avatar, a theme,
--     an age band and learning settings. No birthdate, photo, voice, location or free text from the child.
--   * Row-level security: a parent can only ever read or write their own rows.
--   * Deleting a child or the account deletes all of that child's progress (on delete cascade).

create table if not exists public.children (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name  text not null default '' check (char_length(display_name) <= 24),
  avatar        text not null default '🚗' check (char_length(avatar) <= 8),
  theme         text not null default 'cars'
                check (theme in ('cars','fairies','space','animals','dinos','ocean')),
  age_band      text not null default 'k'
                check (age_band in ('toddler','prek','k','grade1','grade2')),
  settings      jsonb not null default '{}'::jsonb,
  progress      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists children_parent_idx on public.children(parent_id);

create table if not exists public.skill_progress (
  child_id    uuid not null references public.children(id) on delete cascade,
  skill_id    text not null check (char_length(skill_id) <= 64),
  attempts    integer not null default 0 check (attempts >= 0),
  correct     integer not null default 0 check (correct >= 0),
  mastery     real not null default 0 check (mastery between 0 and 1),
  level       integer not null default 1,
  updated_at  timestamptz not null default now(),
  primary key (child_id, skill_id)
);

create table if not exists public.daily_activity (
  child_id  uuid not null references public.children(id) on delete cascade,
  day       date not null,
  minutes   integer not null default 0 check (minutes between 0 and 1440),
  stars     integer not null default 0 check (stars >= 0),
  sessions  integer not null default 0 check (sessions >= 0),
  skills    jsonb not null default '{}'::jsonb,
  primary key (child_id, day)
);

-- Limit how many profiles one account can create (abuse guard).
create or replace function public.lg_children_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.children where parent_id = new.parent_id) >= 8 then
    raise exception 'A family can have up to 8 child profiles';
  end if;
  return new;
end $$;
drop trigger if exists lg_children_limit on public.children;
create trigger lg_children_limit before insert on public.children
  for each row execute function public.lg_children_limit();

create or replace function public.lg_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists lg_children_touch on public.children;
create trigger lg_children_touch before update on public.children
  for each row execute function public.lg_touch();

alter table public.children       enable row level security;
alter table public.skill_progress enable row level security;
alter table public.daily_activity enable row level security;

drop policy if exists "own children" on public.children;
create policy "own children" on public.children for all to authenticated
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());

drop policy if exists "own skill progress" on public.skill_progress;
create policy "own skill progress" on public.skill_progress for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));

drop policy if exists "own daily activity" on public.daily_activity;
create policy "own daily activity" on public.daily_activity for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));

-- Nobody signed out can touch anything.
revoke all on public.children, public.skill_progress, public.daily_activity from anon;
grant select, insert, update, delete on public.children, public.skill_progress, public.daily_activity to authenticated;

-- "Delete my account" button in the parent site: removes the signed-in user and, by cascade, every child and all progress.
create or replace function public.lg_delete_my_account() returns void
language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.lg_delete_my_account() from public, anon;
grant execute on function public.lg_delete_my_account() to authenticated;
