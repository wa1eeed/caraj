-- 0010 — read-only visibility of the ID-numbering generator state for platform staff.
-- app.code_sequences holds the atomic per-prefix/per-year counter and is written only
-- through the SECURITY DEFINER generator (app.next_code). The AdminBilling screen
-- (رسوم المزوّدين وترقيم المعرّفات) surfaces each prefix's next identifier and capacity
-- used, so caraj_admin needs SELECT. It is read-only: inserts/updates stay confined to
-- the generator function. caraj_app/caraj_worker continue to allocate codes only via
-- the function and never touch the table directly.

grant select on app.code_sequences to caraj_admin;
