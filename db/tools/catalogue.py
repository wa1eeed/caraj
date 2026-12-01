"""Regenerate db/TABLES.md and db/ERD.md from a live database. Usage: PGURI=postgres://… python3 db/tools/catalogue.py"""
import subprocess, collections, re, os, glob
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
URI = os.environ.get('PGURI', 'postgresql:///madar')  # libpq env vars supply host/user
def q(sql):
    return subprocess.run(['psql', URI, '-tA', '-F', '\t', '-c', sql], capture_output=True, text=True, check=True).stdout.strip().split('\n')
cols = q("""select c.table_name, c.column_name, case when c.data_type in ('USER-DEFINED','ARRAY') then c.udt_name else c.data_type end, c.is_nullable, coalesce(c.column_default,'')
from information_schema.columns c join information_schema.tables t on t.table_name=c.table_name and t.table_schema=c.table_schema
where c.table_schema='public' and t.table_type='BASE TABLE' order by c.table_name, c.ordinal_position""")
fks = q("""select tc.table_name, kcu.column_name, ccu.table_name from information_schema.table_constraints tc
join information_schema.key_column_usage kcu on kcu.constraint_name=tc.constraint_name and kcu.table_schema=tc.table_schema
join information_schema.constraint_column_usage ccu on ccu.constraint_name=tc.constraint_name and ccu.table_schema=tc.table_schema
where tc.constraint_type='FOREIGN KEY' and tc.table_schema='public'""")
rls = dict(l.split('\t') for l in q("select tablename, rowsecurity from pg_tables where schemaname='public'"))
pol = collections.Counter(q("select tablename from pg_policies where schemaname='public'"))
T = collections.OrderedDict()
for l in cols:
    t, c, ty, n, d = l.split('\t'); T.setdefault(t, []).append((c, ty.lstrip('_') + ('[]' if ty.startswith('_') else ''), n, d))
FK = collections.defaultdict(dict)
for l in fks:
    t, c, r = l.split('\t'); FK[t][c] = r
out = ['# Database table catalogue (generated)', '', 'Generated from the live schema by `db/tools/catalogue.py` after `db/migrations/*.sql`. Do not edit by hand.', '',
       f'Tables: **{len(T)}** in `public` (+ `app.code_sequences`, `app.issued_codes`). RLS column: ✓ = enabled (number of policies).', '']
for f in sorted(glob.glob('migrations/*.sql')):
    names = [n for n in re.findall(r'create table (\w+)', open(f).read()) if n in T]
    out += [f'## {os.path.basename(f)}', '']
    for t in names:
        out.append(f"### `{t}`  ·  RLS {'✓ (' + str(pol[t]) + ')' if rls.get(t) == 't' else '—'}")
        out += ['| Column | Type | Null | Default / FK |', '|---|---|---|---|']
        for c, ty, n, d in T[t]:
            d = d.replace('|', '\\|'); d = d[:57] + '…' if len(d) > 60 else d
            extra = ('→ `' + FK[t][c] + '`') if c in FK[t] else ''
            out.append(f"| `{c}` | {ty} | {'yes' if n == 'YES' else ''} | {' '.join(x for x in [('`' + d + '`') if d else '', extra] if x)} |")
        out.append('')
open('TABLES.md', 'w').write('\n'.join(out) + '\n')
dom = {'identity': ['tenants','users','memberships','roles','branches','plans','api_keys','sessions','devices','files','platform_staff'],
       'orders': ['orders','vehicles','transport_orders','transport_stops','transport_assignments','storage_orders','bays','exit_requests','intake_inspections','handovers','handover_certificates','photos','provider_customers','storage_renewals','order_offers','trucks','driver_profiles','locations'],
       'auctions': ['auction_events','listings','listing_requests','bidder_profiles','deposits','bids','sales','ownership_transfers','ownership_documents','orders','vehicles'],
       'money': ['payments','payment_methods','refunds','ledger_accounts','ledger_transactions','ledger_entries','invoices','invoice_lines','settlements','settlement_lines','statements','credit_accounts','claims','claim_decisions','claim_evidence','orders'],
       'support': ['tickets','ticket_messages','impersonation_sessions','quote_requests','audit_events','notifications','outbound_messages','users','tenants']}
md = ['# ER diagrams (generated, relationships only)', '', 'Mermaid source; GitHub and most editors render it. Columns are in `TABLES.md`.', '']
for d, ts in dom.items():
    md += [f'## {d}', '', '```mermaid', 'erDiagram']
    seen = set()
    for t in ts:
        for c, r in FK.get(t, {}).items():
            if r in ts and r != t and (t, r, c) not in seen:
                seen.add((t, r, c)); md.append(f'  {r} ||--o{{ {t} : "{c}"')
    md += ['```', '']
open('ERD.md', 'w').write('\n'.join(md))
print(f'catalogue: {len(T)} tables, {sum(len(v) for v in FK.values())} foreign keys')
