create table if not exists clients (
  id text primary key,
  name text not null,
  phone text not null default '',
  notes text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists services (
  id text primary key,
  name text not null,
  duration_minutes integer not null,
  price_cents integer not null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists appointments (
  id text primary key,
  client_id text not null references clients (id),
  service_id text not null references services (id),
  starts_at timestamptz not null,
  duration_minutes integer not null,
  price_cents integer not null,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create index if not exists appointments_starts_at_idx on appointments (starts_at);
create index if not exists appointments_client_id_idx on appointments (client_id);
create index if not exists appointments_status_idx on appointments (status);
