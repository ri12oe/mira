-- Gives the Demo button (Start the day, Skip to alert…) to accounts that
-- signed up fresh on a demo number, without touching their data.
-- Run after signing up (any time, as often as you like):
--   npx supabase db query --linked -f supabase/demo-accounts.sql
--
-- seed-demo.sql does this for the seeded accounts. This is for testing the
-- real sign-up flow on the demo numbers (+1 312 555 0101 to 0107).
-- Demo controls only ever act on the caller's own people.

insert into public.demo_accounts (id)
select u.id
from auth.users u
where u.phone in ('13125550101', '13125550102', '13125550103', '13125550104', '13125550105',
                  '13125550106', '13125550107')
on conflict (id) do nothing;

-- Who has the Demo button now
select u.phone, coalesce(c.first_name, '') as first_name
from public.demo_accounts d
join auth.users u on u.id = d.id
left join public.caregivers c on c.id = d.id
order by u.phone;
