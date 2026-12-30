-- =========================================================
-- ضيافتي — 28: تصليحات فحص الأمان (29/12/2026)
--   1) rate_limited بقفل، لحتى الطلبات المتوازية ما تتخطّى الحد
--   2) الكوبون بيرجع رصيده إذا انلغى الطلب
--   3) حد عام لاشتراكات العروض الجديدة
--   4) التحقق بخطوتين: إذا الأدمن مفعّله، ما في صلاحية بكلمة السر لحالها
-- الترتيب: هالملف، وبعده 03_functions.sql كامل.
-- ⚠ إذا رجعت شغّلت 02 أو 24 أو 27، رجاع شغّل هالملف بعدهم.
-- آمن لو انعاد.
-- =========================================================

create or replace function public.rate_limited(p_kind text, p_max int, p_window interval)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_h    json;
  v_ip   text;
  v_hash text;
  v_n    int;
begin
  v_h := coalesce(current_setting('request.headers', true), '{}')::json;
  -- cf-connecting-ip: Cloudflare بيكتب فوقه دايماً، فالجهاز ما بيقدر يزوّره.
  v_ip := btrim(coalesce(
    nullif(v_h->>'cf-connecting-ip', ''),
    nullif(v_h->>'x-real-ip', ''),
    split_part(coalesce(v_h->>'x-forwarded-for', ''), ',', 1),
    ''));
  if v_ip = '' then return false; end if;
  v_hash := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');

  -- محاولات نفس الجهاز بتمشي ورا بعض، مو مع بعض
  perform pg_advisory_xact_lock(hashtext(p_kind || v_hash));

  delete from public.rate_hits where at < now() - interval '1 hour';

  select count(*) into v_n from public.rate_hits
   where kind = p_kind and ip_hash = v_hash and at > now() - p_window;
  if v_n >= p_max then return true; end if;

  insert into public.rate_hits (kind, ip_hash) values (p_kind, v_hash);
  return false;
end $$;
revoke execute on function public.rate_limited(text, int, interval) from public, anon, authenticated;

-- ---------- الكوبون ----------
create or replace function public.coupon_restore()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.coupon_code is null then return new; end if;
  if new.status = 'cancelled' then
    update public.coupons set used_count = greatest(used_count - 1, 0)
     where upper(code) = upper(new.coupon_code);
  elsif old.status = 'cancelled' then
    update public.coupons set used_count = used_count + 1
     where upper(code) = upper(new.coupon_code);
  end if;
  return new;
end $$;
revoke execute on function public.coupon_restore() from public, anon, authenticated;

drop trigger if exists coupon_restore on public.orders;
create trigger coupon_restore
  after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function public.coupon_restore();

-- ---------- اشتراكات العروض: لحد 200 اشتراك جديد بالساعة من الكل ----------
create or replace function public.promo_push_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.promo_push_subscriptions where endpoint = new.endpoint)
     and (select count(*) from public.promo_push_subscriptions
           where created_at > now() - interval '1 hour') >= 200 then
    return null;  -- منتجاهله بهدوء
  end if;
  return new;
end $$;
revoke execute on function public.promo_push_limit() from public, anon, authenticated;

drop trigger if exists promo_push_limit on public.promo_push_subscriptions;
create trigger promo_push_limit
  before insert on public.promo_push_subscriptions
  for each row execute function public.promo_push_limit();

-- ---------- التحقق بخطوتين ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and (coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
          or not exists (select 1 from auth.mfa_factors
                         where user_id = auth.uid() and status = 'verified'));
$$;
-- لو ضاع موبايل التحقق، من SQL Editor (بدّل الإيميل هناك بس):
--   delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'owner@example.com');

-- ---------- فحص: لازم يطلع صفين ----------
select tgname from pg_trigger where tgname in ('coupon_restore', 'promo_push_limit');
