-- =====================================================================
-- Eagle Eye: database access rules (row level security)
--
-- Who can do what after this runs:
--   Admins (emails in admin_users, signed in)  everything
--   Clients (signed in, email = sites.client_email)
--                                              read their own sites, guards, shifts and patrols
--   Guard terminal (public key, not signed in) read what it needs, clock in, clock out, scan
--   Server functions (service role key)        everything (they bypass these rules)
--
-- Safe to run more than once.
-- BEFORE RUNNING: put the admin login email(s) in step 1.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Admin list
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
    email text primary key check (email = lower(email))
);
alter table public.admin_users enable row level security;  -- no policies: only editable from the SQL editor
revoke all on public.admin_users from anon, authenticated;

insert into public.admin_users (email) values
    (lower('REPLACE_WITH_ADMIN_EMAIL'))   -- the email used at /admin/login; add more rows for more admins
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 2. Helper functions (security definer, so policies don't recurse)
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from admin_users where email = lower(auth.jwt() ->> 'email'));
$$;

create or replace function public.client_site_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
    select id from sites
    where client_email is not null and lower(client_email) = lower(auth.jwt() ->> 'email');
$$;

create or replace function public.client_guard_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
    select guard_id from site_assignments where site_id in (select client_site_ids())
    union
    select guard_id from attendance_logs where site_id in (select client_site_ids());
$$;

revoke all on function public.is_admin(), public.client_site_ids(), public.client_guard_ids() from public;
grant execute on function public.is_admin(), public.client_site_ids(), public.client_guard_ids() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Switch on RLS and remove every old policy on our tables
-- ---------------------------------------------------------------------
do $$
declare
    t text;
    p record;
begin
    foreach t in array array['guards','sites','site_assignments','attendance_logs','checkpoints',
                             'checkpoint_assignments','patrol_logs','call_logs'] loop
        execute format('alter table public.%I enable row level security', t);
        for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
            execute format('drop policy %I on public.%I', p.policyname, t);
        end loop;
        -- Admins can do anything
        execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    end loop;
end $$;

-- ---------------------------------------------------------------------
-- 4. Column access for the public key (guard terminal)
--    Signed-in users keep full column access; RLS limits their rows.
-- ---------------------------------------------------------------------
revoke all on public.guards, public.sites, public.site_assignments, public.attendance_logs,
              public.checkpoints, public.checkpoint_assignments, public.patrol_logs, public.call_logs
       from anon;

grant select (id, name, status) on public.guards to anon;                       -- no phone numbers
grant select (id, name, address, lat, lng, radius_meters, shift_mode, patrol_interval_mins)
      on public.sites to anon;                                                   -- no client email
grant select on public.site_assignments to anon;
grant select (id, site_id, name) on public.checkpoints to anon;
grant select on public.checkpoint_assignments to anon;
grant select (id, guard_id, site_id, status, clock_in_time, clock_out_time, selfie_url, device_id)
      on public.attendance_logs to anon;                                         -- no locations
grant insert (guard_id, site_id, lat, lng, selfie_url, status, device_id) on public.attendance_logs to anon;
grant update (clock_out_time, status, selfie_url) on public.attendance_logs to anon;
grant select (id, guard_id, checkpoint_id, scanned_at) on public.patrol_logs to anon;
grant insert (checkpoint_id, guard_id, lat, lng, status) on public.patrol_logs to anon;
-- call_logs: nothing for the public key

-- ---------------------------------------------------------------------
-- 5. Row rules
-- ---------------------------------------------------------------------

-- guards
create policy terminal_read_active on public.guards for select to anon
    using (lower(status) = 'active');
create policy client_read on public.guards for select to authenticated
    using (id in (select public.client_guard_ids()));

-- sites
create policy terminal_read on public.sites for select to anon using (true);
create policy client_read on public.sites for select to authenticated
    using (id in (select public.client_site_ids()));

-- site_assignments
create policy terminal_read on public.site_assignments for select to anon using (true);
create policy client_read on public.site_assignments for select to authenticated
    using (site_id in (select public.client_site_ids()));

-- checkpoints
create policy terminal_read on public.checkpoints for select to anon using (true);
create policy client_read on public.checkpoints for select to authenticated
    using (site_id in (select public.client_site_ids()));

-- checkpoint_assignments
create policy terminal_read on public.checkpoint_assignments for select to anon using (true);

-- attendance_logs
create policy terminal_read on public.attendance_logs for select to anon using (true);
create policy terminal_clock_in on public.attendance_logs for insert to anon
    with check (
        status = 'clocked_in'
        and exists (select 1 from public.site_assignments a
                    where a.guard_id = attendance_logs.guard_id and a.site_id = attendance_logs.site_id)
        and not exists (select 1 from public.attendance_logs o
                        where o.guard_id = attendance_logs.guard_id and o.status = 'clocked_in')
    );
create policy terminal_clock_out on public.attendance_logs for update to anon
    using (status = 'clocked_in')
    with check (status = 'clocked_out' and clock_out_time is not null);
create policy client_read on public.attendance_logs for select to authenticated
    using (site_id in (select public.client_site_ids()));

-- patrol_logs
create policy terminal_read on public.patrol_logs for select to anon using (true);
create policy terminal_scan on public.patrol_logs for insert to anon
    with check (
        exists (select 1
                from public.checkpoints c
                join public.attendance_logs a on a.site_id = c.site_id
                where c.id = patrol_logs.checkpoint_id
                  and a.guard_id = patrol_logs.guard_id
                  and a.status = 'clocked_in')
    );
create policy client_read on public.patrol_logs for select to authenticated
    using (checkpoint_id in (select id from public.checkpoints where site_id in (select public.client_site_ids())));

-- call_logs: admins only (policy from step 3); written by the server function

-- ---------------------------------------------------------------------
-- 6. Selfie photos (storage bucket "selfies")
--    Photos are read through public links. The terminal may upload,
--    and remove a photo at clock-out. Admins can manage everything.
-- ---------------------------------------------------------------------
drop policy if exists selfies_terminal_upload on storage.objects;
drop policy if exists selfies_terminal_remove on storage.objects;
drop policy if exists selfies_admin_all on storage.objects;

create policy selfies_terminal_upload on storage.objects for insert to anon
    with check (bucket_id = 'selfies');
create policy selfies_terminal_remove on storage.objects for delete to anon
    using (bucket_id = 'selfies');
create policy selfies_admin_all on storage.objects for all to authenticated
    using (bucket_id = 'selfies' and public.is_admin())
    with check (bucket_id = 'selfies' and public.is_admin());

commit;

-- ---------------------------------------------------------------------
-- Check: every table should show rls_on = true and its new policies
-- ---------------------------------------------------------------------
select c.relname as table_name, c.relrowsecurity as rls_on,
       (select string_agg(p.policyname, ', ' order by p.policyname)
        from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;
