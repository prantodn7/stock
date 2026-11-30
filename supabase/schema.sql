-- আমার হিসাব খাতা (টাকার হিসাব + স্টক): Supabase SQL Editor-এ পুরোটা একবারে চালান।
-- ফাইলটি একাধিকবার চালানো নিরাপদ: যা আগে থেকে আছে তা আবার তৈরি হবে না, কোনো ডেটা মুছবে না।

-- ╔══════════════════════════════════════════╗
-- ║              টাকার হিসাব                 ║
-- ╚══════════════════════════════════════════╝

create table if not exists public.transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null,
  date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

-- আয় ও ব্যয়ের জন্য নির্দিষ্ট ক্যাটাগরি
-- আগে 'বেতন' (salary) ছিল; এখন বাদ। পুরোনো বেতনের লেনদেন 'অন্যান্য' আয়ে চলে যাবে।
update public.transactions set category = 'other' where type = 'income' and category = 'salary';

-- বিক্রির লেনদেনে কোন পণ্য কতটুকু বিক্রি হলো তা রাখা হয় (অন্য লেনদেনে এগুলো খালি থাকে)
alter table public.transactions add column if not exists product_id bigint;
alter table public.transactions add column if not exists product_name text;
alter table public.transactions add column if not exists unit text;
alter table public.transactions add column if not exists quantity numeric(12, 3);

-- 'sale' = স্টকের পণ্য বিক্রি থেকে আয় (শুধু sell_item() ফাংশন দিয়ে তৈরি হয়)
alter table public.transactions drop constraint if exists transactions_check;
alter table public.transactions drop constraint if exists transactions_category_check;
alter table public.transactions add constraint transactions_category_check check (
  (type = 'income' and category in ('business', 'other', 'sale'))
  or
  (type = 'expense' and category in ('food', 'rent', 'transport', 'bills', 'shopping', 'health', 'other'))
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date);

-- প্রত্যেক ব্যবহারকারী শুধু নিজের সারি দেখতে ও বদলাতে পারবে
alter table public.transactions enable row level security;

drop policy if exists "users can read own transactions" on public.transactions;
create policy "users can read own transactions"
  on public.transactions for select to authenticated
  using ((select auth.uid()) = user_id);

-- বিক্রির সারি সরাসরি যোগ/বদল/মোছা যাবে না, যেন স্টক আর টাকার হিসাব সবসময় মিলে থাকে।
-- বিক্রি: sell_item(), বিক্রি মোছা: cancel_sale()
drop policy if exists "users can add own transactions" on public.transactions;
create policy "users can add own transactions"
  on public.transactions for insert to authenticated
  with check ((select auth.uid()) = user_id and category <> 'sale');

drop policy if exists "users can edit own transactions" on public.transactions;
create policy "users can edit own transactions"
  on public.transactions for update to authenticated
  using ((select auth.uid()) = user_id and category <> 'sale')
  with check ((select auth.uid()) = user_id and category <> 'sale');

drop policy if exists "users can delete own transactions" on public.transactions;
create policy "users can delete own transactions"
  on public.transactions for delete to authenticated
  using ((select auth.uid()) = user_id and category <> 'sale');

-- ╔══════════════════════════════════════════╗
-- ║                  স্টক                    ║
-- ╚══════════════════════════════════════════╝
-- স্টক সব লগইন করা ব্যবহারকারীর জন্য একটাই (দোকানের একই গুদাম)।

create table if not exists public.product2 (
  id bigint generated always as identity primary key,
  name text not null,
  code text not null unique,
  unit text not null check (unit in ('piece', 'kg')),
  quantity numeric(12, 3) not null default 0 check (quantity >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements2 (
  id bigint generated always as identity primary key,
  -- পণ্য মুছে ফেললেও ইতিহাস থাকবে, তাই নাম/কোড/একক আলাদা করে রাখা হয়
  product_id bigint references public.product2 (id) on delete set null,
  product_name text not null,
  product_code text not null,
  unit text not null,
  type text not null check (type in ('in', 'out')),
  amount numeric(12, 3) not null check (amount > 0),
  user_id uuid not null references auth.users (id),
  user_email text,
  created_at timestamptz not null default now()
);

alter table public.product2 enable row level security;
alter table public.stock_movements2 enable row level security;

drop policy if exists "logged-in users can read products" on public.product2;
create policy "logged-in users can read products"
  on public.product2 for select to authenticated using (true);

drop policy if exists "logged-in users can add products" on public.product2;
create policy "logged-in users can add products"
  on public.product2 for insert to authenticated with check (true);

drop policy if exists "logged-in users can edit products" on public.product2;
create policy "logged-in users can edit products"
  on public.product2 for update to authenticated using (true) with check (true);

drop policy if exists "logged-in users can delete products" on public.product2;
create policy "logged-in users can delete products"
  on public.product2 for delete to authenticated using (true);

-- ইতিহাস শুধু পড়া যায়; নতুন সারি কেবল stock_move2() ফাংশনের মাধ্যমে যোগ হয়
drop policy if exists "logged-in users can read stock movements" on public.stock_movements2;
create policy "logged-in users can read stock movements"
  on public.stock_movements2 for select to authenticated using (true);

-- স্টক ইন / আউট: পরিমাণ আপডেট ও ইতিহাসের সারি একই ট্রানজ্যাকশনে সংরক্ষিত হয়।
create or replace function public.stock_move2(p_product_id bigint, p_type text, p_amount numeric)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.product2%rowtype;
  v_new_quantity numeric;
begin
  if auth.uid() is null then
    raise exception 'লগইন করা নেই।';
  end if;

  if p_type is null or p_type not in ('in', 'out') then
    raise exception 'ভুল লেনদেনের ধরন।';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'সঠিক পরিমাণ দিন।';
  end if;

  -- একই সময়ে দুইজন আপডেট করলে যেন গরমিল না হয়, তাই সারিটি লক করা হয়
  select * into v_product from public.product2 where id = p_product_id for update;

  if not found then
    raise exception 'পণ্যটি পাওয়া যায়নি।';
  end if;

  if v_product.unit = 'piece' and p_amount <> trunc(p_amount) then
    raise exception 'পিসের পরিমাণ পূর্ণসংখ্যা হতে হবে।';
  end if;

  if p_type = 'out' and p_amount > v_product.quantity then
    raise exception 'স্টকে পর্যাপ্ত পরিমাণ নেই।';
  end if;

  update public.product2
    set quantity = quantity + case when p_type = 'in' then p_amount else -p_amount end
    where id = p_product_id
    returning quantity into v_new_quantity;

  insert into public.stock_movements2
    (product_id, product_name, product_code, unit, type, amount, user_id, user_email)
  values
    (v_product.id, v_product.name, v_product.code, v_product.unit, p_type, p_amount,
     auth.uid(), auth.jwt() ->> 'email');

  return v_new_quantity;
end;
$$;

revoke execute on function public.stock_move2(bigint, text, numeric) from public, anon;
grant execute on function public.stock_move2(bigint, text, numeric) to authenticated;

-- ╔══════════════════════════════════════════╗
-- ║          বিক্রি (স্টক + টাকা একসাথে)        ║
-- ╚══════════════════════════════════════════╝
-- এই অংশ স্টকের অংশের পরে থাকতে হবে, কারণ এটি stock_move2() ব্যবহার করে।

-- পণ্য বিক্রি: স্টক কমে, স্টকের ইতিহাসে লেখা হয়, আর টাকার হিসাবে আয় যোগ হয় — সব একসাথে।
create or replace function public.sell_item(
  p_product_id bigint, p_quantity numeric, p_amount numeric, p_date date, p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.product2%rowtype;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'টাকার পরিমাণ শূন্যের বেশি হতে হবে।';
  end if;

  -- লগইন, পরিমাণ, পূর্ণসংখ্যা ও পর্যাপ্ত স্টক এখানেই যাচাই হয়
  perform public.stock_move2(p_product_id, 'out', p_quantity);

  select * into v_product from public.product2 where id = p_product_id;

  insert into public.transactions
    (user_id, type, amount, category, date, note, product_id, product_name, unit, quantity)
  values
    (auth.uid(), 'income', p_amount, 'sale', coalesce(p_date, current_date),
     nullif(trim(p_note), ''), v_product.id, v_product.name, v_product.unit, p_quantity);
end;
$$;

-- বিক্রি মোছা: বিক্রির পরিমাণ স্টকে ফেরত যায়, তারপর আয়ের সারি মুছে যায়।
create or replace function public.cancel_sale(p_transaction_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.transactions%rowtype;
begin
  select * into v_tx from public.transactions
    where id = p_transaction_id and user_id = auth.uid() and category = 'sale'
    for update;

  if not found then
    raise exception 'বিক্রিটি পাওয়া যায়নি।';
  end if;

  -- পণ্যটি এর মধ্যে মুছে ফেলা হলে স্টকে ফেরত দেওয়ার কিছু নেই
  if exists (select 1 from public.product2 where id = v_tx.product_id) then
    perform public.stock_move2(v_tx.product_id, 'in', v_tx.quantity);
  end if;

  delete from public.transactions where id = p_transaction_id;
end;
$$;

revoke execute on function public.sell_item(bigint, numeric, numeric, date, text) from public, anon;
grant execute on function public.sell_item(bigint, numeric, numeric, date, text) to authenticated;
revoke execute on function public.cancel_sale(bigint) from public, anon;
grant execute on function public.cancel_sale(bigint) to authenticated;
