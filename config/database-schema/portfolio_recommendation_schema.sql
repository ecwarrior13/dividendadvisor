create table public.portfolio_recommendations (
  id uuid not null default gen_random_uuid (),
  portfolio_id uuid not null,
  ticker text not null,
  action text not null,
  agent_type text not null,
  recommended_quantity numeric(12, 6) null,
  target_price numeric(12, 4) null,
  confidence_score numeric(3, 2) null,
  reasoning jsonb not null,
  metrics jsonb null,
  status text not null default 'pending'::text,
  valid_until timestamp with time zone null,
  executed_transaction_id uuid null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint portfolio_recommendations_pkey primary key (id),
  constraint portfolio_recommendations_executed_transaction_id_fkey foreign KEY (executed_transaction_id) references portfolio_transactions (id),
  constraint portfolio_recommendations_portfolio_id_fkey foreign KEY (portfolio_id) references portfolios (id) on delete CASCADE,
  constraint recommendations_action_chk check (
    (
      action = any (
        array[
          'buy'::text,
          'sell'::text,
          'hold'::text,
          'pass'::text
        ]
      )
    )
  ),
  constraint recommendations_status_chk check (
    (
      status = any (
        array[
          'pending'::text,
          'executed'::text,
          'rejected'::text,
          'expired'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_recommendations_portfolio_id on public.portfolio_recommendations using btree (portfolio_id) TABLESPACE pg_default;

create index IF not exists idx_recommendations_ticker on public.portfolio_recommendations using btree (ticker) TABLESPACE pg_default;

create index IF not exists idx_recommendations_status on public.portfolio_recommendations using btree (status) TABLESPACE pg_default;

create index IF not exists idx_recommendations_created_at on public.portfolio_recommendations using btree (created_at) TABLESPACE pg_default;