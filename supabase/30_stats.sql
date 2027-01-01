-- =========================================================
-- ضيافتي — إحصائيات الموقع: الزيارات، والأصناف اللي انفتحت وانضافت للسلة
-- منحفظ عدد بس لكل يوم، بلا أي شي بيدل عالزبون.
-- ما حدا بيقرأ الجدول ولا بيكتب فيه مباشرة: الزائر بيعد عن طريق track،
-- وصاحب المحل بيقرأ عن طريق get_stats.
-- بده 28_security_fixes.sql (rate_limited). آمن لو انعاد.
-- =========================================================
create table if not exists public.daily_stats (
  day        date   not null,
  kind       text   not null check (kind in ('visit', 'view', 'cart')),
  product_id bigint not null default 0,   -- 0 للزيارات
  n          int    not null default 0,
  primary key (day, kind, product_id)
);
alter table public.daily_stats enable row level security;
revoke all on public.daily_stats from anon, authenticated;

create or replace function public.track(p_kind text, p_product bigint default 0)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind = 'visit' then
    p_product := 0;
  elsif p_kind in ('view', 'cart') then
    if not exists (select 1 from public.products where id = p_product and not hidden) then return; end if;
  else
    return;
  end if;
  -- حد ضد نفخ الأرقام من نفس الجهاز
  if public.rate_limited('track', 150, interval '10 minutes') then return; end if;
  insert into public.daily_stats as d (day, kind, product_id, n)
  values ((now() at time zone 'Asia/Damascus')::date, p_kind, p_product, 1)
  on conflict (day, kind, product_id) do update set n = d.n + 1;
end $$;
revoke execute on function public.track(text, bigint) from public;
grant execute on function public.track(text, bigint) to anon, authenticated;

create or replace function public.get_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Damascus')::date;
  r     jsonb;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  select jsonb_build_object(
    'today', coalesce(sum(n) filter (where day = today), 0),
    'week',  coalesce(sum(n) filter (where day > today - 7), 0),
    'month', coalesce(sum(n), 0))
  into r from public.daily_stats where kind = 'visit' and day > today - 30;

  return r || jsonb_build_object(
    'views', (select coalesce(jsonb_agg(t order by t.n desc), '[]') from (
        select p.name, sum(s.n) as n from public.daily_stats s join public.products p on p.id = s.product_id
        where s.kind = 'view' and s.day > today - 30 group by p.id, p.name order by n desc limit 10) t),
    'carts', (select coalesce(jsonb_agg(t order by t.n desc), '[]') from (
        select p.name, sum(s.n) as n from public.daily_stats s join public.products p on p.id = s.product_id
        where s.kind = 'cart' and s.day > today - 30 group by p.id, p.name order by n desc limit 10) t));
end $$;
revoke execute on function public.get_stats() from public, anon;
grant execute on function public.get_stats() to authenticated;
