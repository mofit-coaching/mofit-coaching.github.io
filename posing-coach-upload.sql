-- Mofit: let the coach upload a client's video into that client's posing folder.
-- Why: clients often send form videos on WhatsApp. The coach needs to bring one
-- into the app himself so he can draw on it in the video studio and the client
-- sees the analysis in their own tab.
--
-- Narrow by design:
--   * INSERT only. Nothing about reading or deleting changes: the coach already
--     reads the bucket (posing_coach_select) and removes media (coach delete media).
--   * bucket "posing" only.
--   * only into a folder whose first path segment is an existing profile with
--     role = 'client'. A coach cannot write into another coach's folder, into
--     the bucket root, or into any other bucket.
--   * clients keep their own rule unchanged (posing_own_insert: own folder only).
--
-- Run once in Supabase > SQL Editor. Safe to re-run.

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'posing_coach_insert'
  ) then
    create policy posing_coach_insert on storage.objects for insert to authenticated
      with check (
        bucket_id = 'posing'
        and public.is_coach()
        and exists (
          select 1
          from public.profiles p
          where p.id::text = (storage.foldername(name))[1]
            and p.role = 'client'
        )
      );
  end if;
end $$;
