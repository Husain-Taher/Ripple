create table if not exists factor_versions (
  version text primary key,
  payload jsonb not null,
  signature text not null,
  published_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key,
  created_at timestamptz not null default now()
);

create table if not exists daily_totals (
  user_id uuid references users(id) on delete cascade,
  day date not null,
  provider text not null,
  replies int not null check (replies between 0 and 10000),
  energy_low real not null check (energy_low >= 0),
  energy_likely real not null check (energy_likely >= 0),
  energy_high real not null check (energy_high >= 0),
  water_low real not null check (water_low >= 0),
  water_likely real not null check (water_likely >= 0),
  water_high real not null check (water_high >= 0),
  factor_version text not null,
  primary key (user_id, day, provider)
);
