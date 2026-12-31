-- Mofit · coach reference library (مكتبة المرجع)
-- One clip per exercise, uploaded by the coach once and reused for every client.
-- Clips live in the private "posing" bucket under ref/<slug>-<ts>.<ext>; the
-- analysis the app computes on upload is stored alongside so it can be shown
-- to a client without re-running the model.
create table if not exists public.form_references (
  exercise   text primary key,
  video_path text not null,
  label      text,
  duration   numeric,
  reps       int,
  analysis   jsonb,
  updated_at timestamptz not null default now()
);
alter table public.form_references enable row level security;

drop policy if exists form_ref_coach on public.form_references;
create policy form_ref_coach on public.form_references for all to authenticated
  using (public.is_coach()) with check (public.is_coach());

-- coach may write reference clips into posing/ref/... only (nothing wider)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='posing_coach_ref_insert') then
    create policy posing_coach_ref_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'posing' and public.is_coach() and (storage.foldername(name))[1] = 'ref');
  end if;
end $$;

-- curated external references (YouTube etc.) have no uploaded file
alter table public.form_references alter column video_path drop not null;
alter table public.form_references add column if not exists source_name text;
alter table public.form_references add column if not exists source_credential text;
alter table public.form_references add column if not exists source_url text;
alter table public.form_references add column if not exists coach_note text;
