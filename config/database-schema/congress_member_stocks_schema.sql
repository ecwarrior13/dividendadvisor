create table public.congress_member_stocks (
  id uuid not null default gen_random_uuid (),
  member_id uuid not null,
  ticker text not null,
  company_name text null,
  transaction_type text not null,
  transaction_date date not null,
  disclosure_date date null,
  amount_min numeric(14, 2) null,
  amount_max numeric(14, 2) null,
  amount_estimated numeric(14, 2) null,
  notes text null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  price numeric null,
  "reportingGap" numeric null,
  constraint congress_member_stocks_pkey primary key (id),
  constraint congress_member_stocks_member_id_fkey foreign KEY (member_id) references congress_members (id) on delete CASCADE,
  constraint congress_member_stocks_transaction_type_check check (
    (
      transaction_type = any (array['BUY'::text, 'SELL'::text, 'HOLD'::text])
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_stocks_member on public.congress_member_stocks using btree (member_id) TABLESPACE pg_default;

create index IF not exists idx_stocks_ticker on public.congress_member_stocks using btree (ticker) TABLESPACE pg_default;

create index IF not exists idx_stocks_transaction_date on public.congress_member_stocks using btree (transaction_date) TABLESPACE pg_default;