-- =========================================================
-- ضيافتي — البيع بالوقية (200 غرام)، للقهوة
-- بيسمح بـ qty_step = 0.2. فحص place_order (ملف 03) بيمشي متل ما هو.
-- آمن لو انعاد.
-- =========================================================
alter table public.products drop constraint if exists products_qty_step_check;
alter table public.products add constraint products_qty_step_check
  check (qty_step is null or qty_step in (0.2, 0.25, 0.5, 1));
