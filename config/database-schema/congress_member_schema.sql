create table public.congress_members (
  id uuid not null default gen_random_uuid (),
  first_name text not null,
  last_name text not null,
  display_name text GENERATED ALWAYS as (
    TRIM(
      both ' '::text
      from
        ((first_name || ' '::text) || last_name)
    )
  ) STORED null,
  chamber public.chamber_type not null,
  party public.party_code not null,
  term_start date not null,
  term_end date null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  state text null,
  constraint congress_members_pkey primary key (id)
) TABLESPACE pg_default;

create index IF not exists idx_congress_members_name on public.congress_members using btree (last_name, first_name) TABLESPACE pg_default;

create index IF not exists idx_congress_members_chamber on public.congress_members using btree (chamber) TABLESPACE pg_default;

create index IF not exists idx_congress_members_party on public.congress_members using btree (party) TABLESPACE pg_default;