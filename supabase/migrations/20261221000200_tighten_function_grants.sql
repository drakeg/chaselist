-- Security advisor follow-up: helpers aren't callable by anon; trigger functions aren't callable at all.
revoke execute on function public.is_admin(), public.my_firm_id(), public.clean_tag(text, text) from public, anon;
revoke execute on function public.handle_new_user(), public.handle_user_email_change() from public, anon, authenticated;
