-- Open removal requests. Promise on /privacy: handled within 7 days.
select id, email, created_at, now() - created_at as waiting
from public.removal_requests where handled_at is null order by created_at;

-- To handle one (replace the email):
-- delete from public.leads where email = 'someone@example.com';
-- update public.removal_requests set handled_at = now() where email = 'someone@example.com' and handled_at is null;
