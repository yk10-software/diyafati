-- =========================================================
-- ضيافتي — 33: رسالة واتساب للزبون لما تتغيّر حالة طلبه (اختيارية من الإعدادات)
-- انشغّل بعد 32. وإذا انعاد 32 لازم ينعاد هالملف بعده.
-- =========================================================
alter table public.settings add column if not exists wa_status_notify boolean not null default false;
-- الجرس على الطلب: رسائل لهالطلب بس، لما الزر العام مطفي
alter table public.orders add column if not exists wa_notify boolean not null default false;

-- شكل النتيجة تغيّر، فلازم نمسح الدالة القديمة
drop function if exists public.bot_watch(text);
create function public.bot_watch(p_key text)
returns table (kind text, id uuid, code text, phone text, status text, name text, total bigint, token text)
language sql stable security definer set search_path = ''
as $$
  select 'delivered', o.id, o.code, o.phone, o.status, o.customer_name, o.total, o.token
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and o.status = 'delivered'
    and o.delivered_at between now() - interval '24 hours' and now() - interval '2 hours'
    and not exists (select 1 from public.reviews r where r.order_id = o.id)
  union all
  select 'pending', o.id, o.code, null, o.status, null, null, null
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and o.status = 'new'
    and o.created_at between now() - interval '24 hours' and now() - interval '1 hour'
  union all
  -- التغييرات بآخر نص ساعة بس، وإذا الزر العام شغّال أو جرس الطلب
  select 'status', o.id, o.code, o.phone, o.status, o.customer_name, o.total, o.token
  from public.orders o
  where encode(sha256(convert_to(p_key, 'UTF8')), 'hex') = '636e369020e925ab1811d64aa1a3419e9b68892f2c487de7f16fe753dfbb30e6'
    and (o.wa_notify or exists (select 1 from public.settings s where s.id = 1 and s.wa_status_notify))
    and case o.status
          when 'preparing' then o.preparing_at
          when 'on_way'    then o.on_way_at
          when 'delivered' then o.delivered_at
          when 'cancelled' then o.cancelled_at
        end > now() - interval '30 minutes';
$$;

revoke all on function public.bot_watch(text) from public;
grant execute on function public.bot_watch(text) to anon;
