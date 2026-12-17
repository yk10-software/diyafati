-- =========================================================
-- ضيافتي — 27: حد للطلبات لكل جهاز + بصمة IP أصعب بالتزوير + hero_videos للقراءة بس
-- (من فحص الأمان 17/12/2026)
--
-- المشكلة 1: place_order كان فيه حد لكل رقم هاتف (الزبون بيغيّره) وحد عام
--   30 طلب بالدقيقة. شخص بيبعت 30 طلب وهمي بالدقيقة بيغرق صاحب المحل
--   بالإشعارات وبيخلّي كل زبون حقيقي يشوف «مشغول».
-- المشكلة 2: rate_limited كانت تاخد أول عنوان من x-forwarded-for، وهاد
--   الجهاز بيقدر يكتبه بنفسه، فالحد (كوبونات، اشتراك العروض) كان ينتخطّى.
--
-- الحل: 1) rate_limited بتفضّل cf-connecting-ip (بيحطه Cloudflare وما بيتزوّر)،
--         وبعدين x-real-ip، وآخر شي x-forwarded-for.
--       2) place_order بيحسب 5 طلبات لكل جهاز كل 10 دقايق (بالملف 03).
--
-- الترتيب: شغّل هالملف أول، وبعده 03_functions.sql كامل (فيه place_order الجديد).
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

  -- تنظيف: ما منخلّي شي أقدم من ساعة
  delete from public.rate_hits where at < now() - interval '1 hour';

  select count(*) into v_n from public.rate_hits
   where kind = p_kind and ip_hash = v_hash and at > now() - p_window;
  if v_n >= p_max then return true; end if;

  insert into public.rate_hits (kind, ip_hash) values (p_kind, v_hash);
  return false;
end $$;

revoke execute on function public.rate_limited(text, int, interval) from public, anon, authenticated;

-- ---------- hero_videos: الزائر للقراءة بس ----------
-- Supabase بيعطي الجداول الجديدة كل الصلاحيات لـ anon تلقائياً، وملف 19 كان بس
-- بيضيف select من غير ما يسحب الباقي (ظهر بالفحص عالحيّة). الـRLS كان بيمنع الكتابة،
-- بس TRUNCATE ما بيمرّ على الـRLS، فلازم تنسحب الصلاحية نفسها.
revoke all on public.hero_videos from anon;
grant select on public.hero_videos to anon;

-- ---------- فحص ----------
-- لازم يطلع: anon_can_call = false، و hero_anon_privs = SELECT بس
select has_function_privilege('anon', 'public.rate_limited(text, int, interval)', 'execute') as anon_can_call,
       (select string_agg(privilege_type, ',') from information_schema.role_table_grants
         where table_schema = 'public' and table_name = 'hero_videos' and grantee = 'anon') as hero_anon_privs;
