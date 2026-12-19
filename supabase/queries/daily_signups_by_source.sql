-- Daily signups by channel (utm_source), form position and tier. Run in the Supabase SQL editor.
select
  date_trunc('day', created_at at time zone 'America/New_York')::date as day,
  coalesce(nullif(split_part(source, ':', 2), ''), 'direct') as channel,
  split_part(source, ':', 1) as form,
  coalesce(tier, '-') as tier,
  coalesce(variant, '-') as headline,
  coalesce(campaign, '-') as campaign,
  count(*) as signups
from public.leads
group by 1, 2, 3, 4, 5, 6
order by 1 desc, 7 desc;
