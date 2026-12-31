-- Food label reads: one row per label image actually read.
-- Records both labels that showed additives and labels that showed none,
-- so a clean label is never read twice and a food can be called كامل on evidence.
create table if not exists food_label_reads (
  barcode text primary key,
  food_id bigint references foods(id) on delete set null,
  image_url text not null,
  source_page text,
  has_additives boolean not null,
  e_numbers text[] not null default '{}',
  notes text,
  read_at timestamptz not null default now()
);

alter table food_label_reads enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'food_label_reads' and policyname = 'food_label_reads_read') then
    create policy food_label_reads_read on food_label_reads for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'food_label_reads' and policyname = 'food_label_reads_coach') then
    create policy food_label_reads_coach on food_label_reads for all to authenticated using (is_coach()) with check (is_coach());
  end if;
end $$;
