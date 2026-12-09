-- Resets the sign-up showcase: deletes the accounts made by signing up fresh
-- on the two sign-up demo numbers, so you can sign up again from scratch.
-- Run before each sign-up showcase (any time, as often as you like):
--   npx supabase db query --linked -f supabase/reset-signup-demo.sql
--
--   +1 312 555 0106  sign up as a caregiver ("I'm looking after someone")
--   +1 312 555 0107  sign up as "I'm checking in for myself"
--   +1 312 555 0108  (no account) the person the new caregiver adds in setup
--
-- Only these two numbers are ever deleted. Jordan, Mo, Ana and the rest of
-- seed-demo.sql are not touched, so the main demo keeps working.
-- Deleting the sign-in account removes everything under it through the
-- "on delete cascade" rules: caregiver row → takers → backups, invites,
-- check-ins and sends; push sign-ins; the Demo button.
-- (A profile photo, if you added one, stays in Storage; SQL can't delete files.)

begin;

delete from auth.users
where phone in ('13125550106', '13125550107');

commit;

-- What's left on the demo numbers (0106 and 0107 should be gone)
select u.phone, coalesce(c.first_name, '') as first_name
from auth.users u
left join public.caregivers c on c.id = u.id
where u.phone like '1312555010%'
order by u.phone;
