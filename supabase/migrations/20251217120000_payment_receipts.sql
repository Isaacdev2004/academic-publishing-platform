-- Bank transfer payment receipts (alternative to Paystack)

create table if not exists public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  payment_type text not null check (payment_type in ('book_order', 'article', 'manuscript')),
  reference_id text not null,
  amount numeric not null check (amount >= 0),
  currency text not null default 'NGN',
  receipt_path text not null,
  transfer_reference text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id)
);

create index if not exists payment_receipts_user_id_idx on public.payment_receipts (user_id);
create index if not exists payment_receipts_status_idx on public.payment_receipts (status);
create index if not exists payment_receipts_reference_idx on public.payment_receipts (payment_type, reference_id);

alter table public.manuscript_submissions
  add column if not exists payment_status text not null default 'not_required'
    check (payment_status in ('not_required', 'awaiting_verification', 'paid', 'rejected'));

alter table public.payment_receipts enable row level security;

drop policy if exists "Users can view own payment receipts" on public.payment_receipts;
create policy "Users can view own payment receipts"
  on public.payment_receipts for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own payment receipts" on public.payment_receipts;
create policy "Users can insert own payment receipts"
  on public.payment_receipts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins can view all payment receipts" on public.payment_receipts;
create policy "Admins can view all payment receipts"
  on public.payment_receipts for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

drop policy if exists "Admins can update payment receipts" on public.payment_receipts;
create policy "Admins can update payment receipts"
  on public.payment_receipts for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

insert into public.site_settings (key, value, updated_at)
values (
  'payment',
  jsonb_build_object(
    'bankAccountName', 'PRAGMASAM GLOBAL LTD',
    'bankAccountNumber', '1312792542',
    'bankName', 'Zenith Bank',
    'paymentInstructions', 'Transfer the exact amount to the account below. Use your email or reference in the transfer narration, then upload your bank receipt.',
    'manuscriptProcessingFee', 0,
    'enablePaystack', false
  ),
  now()
)
on conflict (key) do nothing;

-- Receipt uploads use the existing `manuscripts` bucket under payment-receipts/{user_id}/
drop policy if exists "Users upload own payment receipts" on storage.objects;
create policy "Users upload own payment receipts"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'manuscripts'
    and (storage.foldername(name))[1] = 'payment-receipts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "Users read own payment receipts" on storage.objects;
create policy "Users read own payment receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'manuscripts'
    and (storage.foldername(name))[1] = 'payment-receipts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "Admins read payment receipts" on storage.objects;
create policy "Admins read payment receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'manuscripts'
    and (storage.foldername(name))[1] = 'payment-receipts'
    and exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );