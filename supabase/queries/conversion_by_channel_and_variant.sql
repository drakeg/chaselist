-- Visits, signups and conversion by channel and headline variant. Run in the Supabase SQL editor.
with v as (
  select coalesce(source, 'direct') as channel, coalesce(variant, '-') as variant, count(*) as visits
  from public.page_views where path = '/' group by 1, 2
), l as (
  select coalesce(nullif(split_part(source, ':', 2), ''), 'direct') as channel, coalesce(variant, '-') as variant,
         count(*) as signups, count(tier) as picked_tier
  from public.leads group by 1, 2
)
select coalesce(v.channel, l.channel) as channel, coalesce(v.variant, l.variant) as variant,
       coalesce(visits, 0) as visits, coalesce(signups, 0) as signups, coalesce(picked_tier, 0) as picked_tier,
       round(100.0 * coalesce(signups, 0) / nullif(visits, 0), 1) as conversion_pct
from v full join l on v.channel = l.channel and v.variant = l.variant
order by visits desc nulls last;
