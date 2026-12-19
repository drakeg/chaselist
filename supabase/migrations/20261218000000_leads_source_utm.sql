-- Allow a UTM channel after the form position in leads.source, e.g. 'hero:reddit'.
-- Backward compatible: the four bare positions are still valid.
alter table public.leads drop constraint leads_source_check;
alter table public.leads add constraint leads_source_check
  check (source ~ '^(hero|how-it-works|final-cta|pricing)(:[a-z0-9._-]{1,40})?$');
