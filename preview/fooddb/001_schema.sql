-- MOFIT Egyptian packaged-product layer
-- Adds the full-panel columns, the additive dictionary and the import/undo bookkeeping.
-- Nothing here changes an existing value: fills are recorded in food_fill_undo first.

alter table foods add column if not exists salt_g numeric;
alter table foods add column if not exists added_sugar_g numeric;
alter table foods add column if not exists trans_fat_g numeric;
alter table foods add column if not exists cholesterol_mg numeric;
alter table foods add column if not exists source_url text;
alter table foods add column if not exists panel_source text;
alter table foods add column if not exists product_key text;
alter table foods add column if not exists package_g numeric;

create index if not exists foods_product_key_idx on foods(product_key);

-- E-number dictionary (Arabic names shown in the app)
create table if not exists additives (
  e_number  text primary key,
  name_ar   text not null,
  name_en   text,
  class_ar  text,
  source    text
);

-- which product lists which additive
create table if not exists food_additives (
  food_id  bigint not null references foods(id) on delete cascade,
  e_number text   not null references additives(e_number),
  primary key (food_id, e_number)
);
create index if not exists food_additives_e_idx on food_additives(e_number);

-- every write to an existing food row leaves its old value here first
create table if not exists food_fill_undo (
  id         bigserial primary key,
  food_id    bigint not null,
  field      text   not null,
  old_value  text,
  new_value  text,
  source_url text,
  applied_at timestamptz not null default now()
);

-- one row per candidate product before it is applied to foods
create table if not exists food_import_staging (
  id              bigserial primary key,
  source          text not null,
  source_url      text,
  barcode         text,
  name_ar         text,
  brand           text,
  category        text,
  payload         jsonb not null,
  status          text not null default 'new',   -- new | matched | inserted | skipped
  matched_food_id bigint,
  created_at      timestamptz default now()
);
create index if not exists food_staging_status_idx on food_import_staging(status);

alter table additives enable row level security;
alter table food_additives enable row level security;
alter table food_fill_undo enable row level security;
alter table food_import_staging enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename='additives' and policyname='additives_read') then
    create policy additives_read on additives for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='food_additives' and policyname='food_additives_read') then
    create policy food_additives_read on food_additives for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='food_fill_undo' and policyname='food_fill_undo_coach') then
    create policy food_fill_undo_coach on food_fill_undo for all to authenticated using (is_coach()) with check (is_coach());
  end if;
  if not exists (select 1 from pg_policies where tablename='food_import_staging' and policyname='food_staging_coach') then
    create policy food_staging_coach on food_import_staging for all to authenticated using (is_coach()) with check (is_coach());
  end if;
  if not exists (select 1 from pg_policies where tablename='additives' and policyname='additives_coach') then
    create policy additives_coach on additives for all to authenticated using (is_coach()) with check (is_coach());
  end if;
  if not exists (select 1 from pg_policies where tablename='food_additives' and policyname='food_additives_coach') then
    create policy food_additives_coach on food_additives for all to authenticated using (is_coach()) with check (is_coach());
  end if;
end $$;
