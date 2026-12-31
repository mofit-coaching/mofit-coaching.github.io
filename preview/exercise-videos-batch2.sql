-- exercise-videos-batch2.sql
-- Second batch for the coach's exercise video library (exercise_videos).
-- 12 clips from credentialed channels, chosen by Mohammed on Dec 15, 2026
-- ("املا بفيديوهات ناس محترفة و موثقين"). Applied to the live project Dec 16, 2026.
-- Safe to re-run: updates the URL for the same exercise name and never touches
-- any other row, alternative or client program.
--
-- Channels: E3 Rehab (DPTs) x5, The Barbell Physio (Dr. Zach Long, PT, DPT, SCS) x3,
-- Renaissance Periodization (Dr. Mike Israetel, PhD) x2, Hinge Health x1,
-- Rehab and Revive (Dr. Justin Lin, PT, DPT) x1.
--
-- Name notes:
--  * REAR DELT STRAIGHT-ARM RAISE 45 - the old "rear delt row, straight arm 45" entry,
--    renamed with his approval (Dec 15) so the name matches the RP straight-arm clip.
--  * DB ARNOLD SHOULDER PRESS - already existed in the library (men's home matrix);
--    this only attaches the video.
--  * The other 10 names are new library entries (they were never in the app data).

insert into public.exercise_videos (name, video_url, updated_at) values
  ('90-90 BREATHING',              'https://www.youtube.com/watch?v=hV5TniaPBa0', now()),
  ('CAT-CAMEL',                    'https://www.youtube.com/watch?v=FLQDiUccsko', now()),
  ('PELVIC TILT',                  'https://www.youtube.com/watch?v=4IsHdPiDWik', now()),
  ('GLUTE BRIDGE',                 'https://www.youtube.com/watch?v=_bCmHW_mLCU', now()),
  ('SIT TO STAND',                 'https://www.youtube.com/watch?v=qveKmiXEkIQ', now()),
  ('HIP HINGE',                    'https://www.youtube.com/watch?v=PFTbN1oROlA', now()),
  ('WALKING',                      'https://www.youtube.com/watch?v=ZFqwPExMbIQ', now()),
  ('SMITH MACHINE SHOULDER PRESS', 'https://www.youtube.com/watch?v=OLqZDUUD2b0', now()),
  ('REAR DELT STRAIGHT-ARM RAISE 45','https://www.youtube.com/watch?v=qz1OLup4W_M', now()),
  ('BOX SQUAT',                    'https://www.youtube.com/watch?v=LYtagQH6P5k', now()),
  ('SUITCASE CARRY',               'https://www.youtube.com/watch?v=IAa-5uP7tSY', now()),
  ('DB ARNOLD SHOULDER PRESS',     'https://www.youtube.com/watch?v=A4a_O8y8NkI', now())
on conflict (name) do update set video_url = excluded.video_url, updated_at = now();
