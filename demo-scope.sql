-- Demo / test accounts are scoped to demo data only.
--
-- Why: every coach check in this database was "does this user's profile say
-- role = coach". A test account that carries that role therefore saw every real
-- client's records, in every table and in storage. This file adds one flag that
-- separates test accounts from real ones, routes every coach helper through a
-- single decision point, and gives demo accounts a narrow policy set that only
-- reaches rows marked demo.
--
-- Applied 2026-12-09. Rollback is at the bottom of this file, in full.

begin;

-- 1. the flag
alter table public.profiles add column if not exists is_demo boolean not null default false;

-- 2. the accounts that exist today
update public.profiles set is_demo = true
 where email in ('design-demo-coach@demo.test', 'design-demo-client@demo.test');

-- 3. one place that decides who is a real coach
create or replace function public.is_real_coach()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select exists (
    select 1 from public.profiles
     where id = auth.uid() and role = 'coach' and is_demo = false
  )
$fn$;

create or replace function public.is_demo_account()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select exists (
    select 1 from public.profiles
     where id = auth.uid() and is_demo = true
  )
$fn$;

-- 4. every coach helper now answers from that one decision
create or replace function public.is_coach()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select public.is_real_coach()
$fn$;

create or replace function public.chat_is_coach()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select public.is_real_coach()
$fn$;

create or replace function public.assets_is_coach()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select public.is_real_coach()
$fn$;

create or replace function public.league_is_coach()
returns boolean language sql stable security definer set search_path to 'public' as $fn$
  select public.is_real_coach()
$fn$;

-- 5. the one policy that checked the role inline instead of the helper
drop policy if exists "coach reads program archive" on public.program_archive;
create policy "coach reads program archive" on public.program_archive
  for select using (public.is_coach());

-- 6. what a demo account can reach: demo rows, nothing else
drop policy if exists profiles_demo on public.profiles;
create policy profiles_demo on public.profiles
  for all using (public.is_demo_account() and is_demo)
  with check (public.is_demo_account() and is_demo);

do $$
declare t text;
begin
  foreach t in array array['habits','meal_items','set_logs','body_logs','checkins',
                           'client_supplements','client_events','diet_plan_items'] loop
    execute format('drop policy if exists %I on public.%I', t||'_demo', t);
    execute format($f$
      create policy %I on public.%I for all
        using (public.is_demo_account() and exists (
          select 1 from public.profiles p where p.id = %I.client_id and p.is_demo))
        with check (public.is_demo_account() and exists (
          select 1 from public.profiles p where p.id = %I.client_id and p.is_demo))
    $f$, t||'_demo', t, t, t);
  end loop;
end $$;

commit;


-- ---------------------------------------------------------------------------
-- HOW THIS WAS VERIFIED (2026-12-09, against the live project)
-- ---------------------------------------------------------------------------
-- As the demo coach (design-demo-coach@demo.test), through the app's own REST
-- API with a real JWT:
--   profiles where role = client : 2 rows, both @demo.test   (before: 20 real clients)
--   habits 6, meal_items 6, set_logs 6, body_logs 2, checkins 2, client_events 3
--   program_archive 0, client_supplements 0, diet_plan_items 0, messages 0
-- As the real coach (deaglerecords@gmail.com), same path, after the change:
--   profiles where role = client : 20 rows, 20 active, 34 saved programs,
--   and all 11 coach screens render at 390 and 1280.
--
-- The demo coach's sessions were revoked globally afterwards
-- (POST /auth/v1/logout?scope=global): auth.sessions 2 -> 0, refresh tokens 3 -> 0.
-- An access token already issued stays valid until it expires: 3600 s (1 hour).
--
-- ---------------------------------------------------------------------------
-- TEST DATA that exists because of this work (all of it inside @demo.test)
-- ---------------------------------------------------------------------------
--   profiles: demo-client-two@demo.test (client, is_demo = true)
--   rows: habits 6, meal_items 6, set_logs 6, body_logs 2, checkins 2, client_events 3
--   The set_logs rows use week 9001 on purpose: set_logs carries
--   UNIQUE (exercise_id, week, set_no) with no client_id, so ordinary week
--   numbers collide with a real client's rows. That constraint is a separate bug.
-- To remove the demo data later: delete rows whose client_id belongs to a
-- profile with is_demo = true, then delete that profile.

-- ---------------------------------------------------------------------------
-- ROLLBACK (run this whole block to put everything back exactly as it was)
-- ---------------------------------------------------------------------------
-- begin;
--   drop policy if exists profiles_demo on public.profiles;
--   drop policy if exists habits_demo on public.habits;
--   drop policy if exists meal_items_demo on public.meal_items;
--   drop policy if exists set_logs_demo on public.set_logs;
--   drop policy if exists body_logs_demo on public.body_logs;
--   drop policy if exists checkins_demo on public.checkins;
--   drop policy if exists client_supplements_demo on public.client_supplements;
--   drop policy if exists client_events_demo on public.client_events;
--   drop policy if exists diet_plan_items_demo on public.diet_plan_items;
--
--   create or replace function public.is_coach()
--   returns boolean language sql stable security definer set search_path to 'public' as $fn$
--     select exists(select 1 from public.profiles where id=auth.uid() and role='coach')
--   $fn$;
--   create or replace function public.chat_is_coach()
--   returns boolean language sql stable security definer set search_path to 'public' as $fn$
--     select exists(select 1 from public.profiles where id = auth.uid() and role = 'coach')
--   $fn$;
--   create or replace function public.assets_is_coach()
--   returns boolean language sql stable security definer set search_path to 'public' as $fn$
--     select exists (select 1 from public.profiles where id = auth.uid() and role = 'coach')
--   $fn$;
--   create or replace function public.league_is_coach()
--   returns boolean language sql stable security definer set search_path to 'public' as $fn$
--     select exists (select 1 from public.profiles where id = auth.uid() and role = 'coach')
--   $fn$;
--
--   drop policy if exists "coach reads program archive" on public.program_archive;
--   create policy "coach reads program archive" on public.program_archive
--     for select using ((EXISTS ( SELECT 1
--        FROM profiles
--       WHERE ((profiles.id = auth.uid()) AND (profiles.role = 'coach'::text)))));
--
--   drop function if exists public.is_real_coach();
--   drop function if exists public.is_demo_account();
--   -- the is_demo column stays: it is inert once the helpers above are restored.
-- commit;
