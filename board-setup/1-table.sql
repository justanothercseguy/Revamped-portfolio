-- Paste this into Supabase: SQL Editor > New query > Run.
-- The tables live in their own schema, so the public web API can't see them.
-- Only the board function can read or change pins.
create schema if not exists board;
revoke all on schema board from public;

create table if not exists board.pins (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  state   text not null default 'up' check (state in ('up', 'reported', 'removed')),
  paper   smallint not null check (paper between 0 and 4),
  name    text not null default '' check (char_length(name) <= 24),
  note    text not null default '' check (char_length(note) <= 140),
  drawing jsonb not null default '[]' check (pg_column_size(drawing) < 60000),
  visitor text not null unique,   -- one pin per browser
  device  text not null unique    -- one pin per network and browser type, stored scrambled
);

-- Songs visitors added to your playlist, after the ones in songs.js.
create table if not exists board.songs (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  state  text not null default 'up' check (state in ('up', 'removed')),
  track  text not null unique,    -- the song's id on Spotify
  title  text not null check (char_length(title) <= 200),
  name   text not null default '' check (char_length(name) <= 24),
  device text not null            -- stored scrambled, for the limit of three each
);

-- Counts recent attempts, so nobody can flood the board.
create table if not exists board.tries (
  at     timestamptz not null default now(),
  what   text not null,
  device text not null,
  network text not null
);
create index if not exists tries_at on board.tries (at);

alter table board.pins enable row level security;
alter table board.songs enable row level security;
alter table board.tries enable row level security;
