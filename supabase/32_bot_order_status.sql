-- =========================================================
-- ضيافتي — 32: دوال بوت الواتساب
-- محمية بمفتاح سري موجود عند البوت (هون بس بصمته sha256).
-- =========================================================

-- حالة طلبات رقم الزبون: رقم الطلب وحالته بس
create or replace function public.bot_order_status(p_key text, p_phone text)
returns table (code text, status text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select o.code, o.status, o.created_at
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and length(regexp_replace(p_phone, '\D', '', 'g')) >= 9
    and right(regexp_replace(o.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
    and o.created_at > now() - interval '30 days'
  order by o.created_at desc
  limit 3;
$$;

-- الطلبات المسلّمة (ليطلب تقييم) والمعلّقة أكتر من ساعة (لينبّه المحل)
create or replace function public.bot_watch(p_key text)
returns table (kind text, code text, phone text)
language sql stable security definer set search_path = ''
as $$
  select 'delivered', o.code, o.phone
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and o.status = 'delivered'
    and o.delivered_at between now() - interval '24 hours' and now() - interval '2 hours'
    and not exists (select 1 from public.reviews r where r.order_id = o.id)
  union all
  select 'pending', o.code, null
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and o.status = 'new'
    and o.created_at between now() - interval '24 hours' and now() - interval '1 hour';
$$;

revoke all on function public.bot_order_status(text, text) from public;
revoke all on function public.bot_watch(text) from public;
grant execute on function public.bot_order_status(text, text) to anon;
grant execute on function public.bot_watch(text) to anon;
