-- Macros per day type (يوم تمرين / يوم راحة).
-- The training day keeps the plan-wide manual_p_g / manual_c_g / manual_f_g columns,
-- so every number already typed stays on the training day. The rest day gets its own
-- three grams; a rest day with no numbers keeps following the training day.
-- Run once in the Supabase SQL editor. Idempotent.
alter table public.profiles add column if not exists manual_p_g_rest numeric;
alter table public.profiles add column if not exists manual_c_g_rest numeric;
alter table public.profiles add column if not exists manual_f_g_rest numeric;
