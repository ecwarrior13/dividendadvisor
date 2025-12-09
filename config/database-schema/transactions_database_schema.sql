create table public.transactions (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  position_id uuid not null,
  type text not null,
  qty numeric(20, 6) null,
  price numeric(18, 6) null,
  fee numeric(18, 6) null,
  amount numeric(18, 2) null,
  ts timestamp with time zone not null default now(),
  note text null,
  signal_id uuid null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint transactions_pkey primary key (id),
  constraint transactions_position_id_fkey foreign KEY (position_id) references positions (id) on delete CASCADE,
  constraint transactions_signal_id_fkey foreign KEY (signal_id) references signals (id) on delete set null,
  constraint transactions_qty_required_chk check (
    (
      (
        (type = any (array['buy'::text, 'sell'::text]))
        and (qty is not null)
        and (qty > (0)::numeric)
      )
      or (
        (type = any (array['dividend'::text, 'fee'::text]))
        and (qty is null)
      )
    )
  ),
  constraint transactions_amount_required_chk check (
    (
      (
        (type = any (array['dividend'::text, 'fee'::text]))
        and (amount is not null)
      )
      or (
        (type = any (array['buy'::text, 'sell'::text]))
        and (amount is null)
      )
    )
  ),
  constraint transactions_type_chk check (
    (
      type = any (
        array[
          'buy'::text,
          'sell'::text,
          'dividend'::text,
          'fee'::text
        ]
      )
    )
  ),
  constraint transactions_fee_nonneg_chk check (
    (
      (fee is null)
      or (fee >= (0)::numeric)
    )
  ),
  constraint transactions_price_required_chk check (
    (
      (
        (type = any (array['buy'::text, 'sell'::text]))
        and (price is not null)
        and (price >= (0)::numeric)
      )
      or (
        (type = any (array['dividend'::text, 'fee'::text]))
        and (price is null)
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_transactions_user_id on public.transactions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_transactions_position on public.transactions using btree (position_id) TABLESPACE pg_default;

create index IF not exists idx_transactions_ts on public.transactions using btree (ts) TABLESPACE pg_default;

create index IF not exists idx_transactions_type_ts on public.transactions using btree (type, ts) TABLESPACE pg_default;

create index IF not exists idx_transactions_signal on public.transactions using btree (signal_id) TABLESPACE pg_default;

create trigger trg_transactions_touch BEFORE
update on transactions for EACH row
execute FUNCTION touch_updated_at ();