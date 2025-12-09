create table public.portfolios (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  code text not null,
  name text not null,
  goal_text text null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  initial_capital numeric(12, 2) not null default 10000.00,
  monthly_contribution numeric(12, 2) not null default 0.00,
  next_contribution_date date null,
  rebalance_frequency text null default 'monthly'::text,
  risk_tolerance text null default 'moderate'::text,
  status text not null default 'active'::text,
  current_cash numeric(12, 2) not null default 10000.00,
  constraint portfolios_pkey primary key (id),
  constraint portfolios_name_per_user_uniq unique (user_id, name),
  constraint portfolios_code_chk check (
    (
      code = any (
        array[
          'dgi'::text,
          'hy'::text,
          'growth'::text,
          'politico'::text
        ]
      )
    )
  ),
  constraint portfolios_status_chk check (
    (
      status = any (
        array['active'::text, 'paused'::text, 'closed'::text]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_portfolios_user_id on public.portfolios using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_portfolios_code on public.portfolios using btree (code) TABLESPACE pg_default;

create trigger trg_portfolios_touch BEFORE
update on portfolios for EACH row
execute FUNCTION touch_updated_at ();