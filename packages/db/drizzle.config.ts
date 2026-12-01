import { defineConfig } from 'drizzle-kit';

// SQL-first: the schema is owned by db/migrations/*.sql. We introspect the live
// `caraj` database and generate the Drizzle schema from it (CLAUDE.md §2, docs/16).
// Introspection needs a LOGIN role (the API's caraj_app is nologin), so use a
// superuser/owner URL here — never the runtime app URL.
const url =
  process.env.DRIZZLE_DB_URL ??
  process.env.DATABASE_URL_OWNER ??
  'postgres://postgres@localhost:5432/caraj';

export default defineConfig({
  dialect: 'postgresql',
  out: './src/generated',
  dbCredentials: { url },
  schemaFilter: ['public'],
  casing: 'snake_case',
});
