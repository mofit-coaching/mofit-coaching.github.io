-- Mofit: body scan on the sign-up form (hidden idea 3).
-- Run once in Supabase > SQL Editor, AFTER signup.sql. Nothing breaks if you
-- skip it: the scan still rides in the WhatsApp message and in the coach card
-- for the current session. This just makes it stick to the profile row so it
-- survives a reload and shows up for the coach every time.
--
-- Adds two columns and re-installs the sign-up trigger with them included.

alter table public.profiles
  add column if not exists signup_focus text,
  add column if not exists signup_goal  text;

create or replace function public.handle_signup_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.raw_user_meta_data->>'signup','') = 'true' then
    insert into public.profiles (id, full_name, email, phone, role, active, training_days, signup_days, signup_steps, signup_plan, signup_focus, signup_goal)
    values (
      new.id,
      left(coalesce(new.raw_user_meta_data->>'full_name',''), 80),
      new.email,
      left(coalesce(new.raw_user_meta_data->>'phone',''), 20),
      'client',          -- always client, never taken from user input
      false,             -- inactive until the coach approves
      least(greatest(coalesce((new.raw_user_meta_data->>'training_days')::int, 3),1),7),
      left(new.raw_user_meta_data->>'signup_days', 100),
      nullif(new.raw_user_meta_data->>'signup_steps','')::int,
      left(new.raw_user_meta_data->>'signup_plan', 80),
      left(new.raw_user_meta_data->>'signup_focus', 160),
      left(new.raw_user_meta_data->>'signup_goal', 200)
    )
    on conflict (id) do nothing;
  end if;
  return new;
end $$;
