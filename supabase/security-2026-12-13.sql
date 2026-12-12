-- Run AFTER the matching code is live: the forms now write with the server key.

-- The public browser key can no longer insert into the form tables directly,
-- which skipped the validation and the rate limit.
drop policy if exists "anon can insert contact messages" on public.contact_messages;
drop policy if exists "anon can insert service requests" on public.service_requests;
revoke insert on public.contact_messages from anon, authenticated;
revoke insert on public.service_requests from anon, authenticated;

-- Signed-in users may change only the listed columns of their own profile.
revoke all on public.profiles from authenticated;
grant select, update (full_name, locale, updated_at) on public.profiles to authenticated;
