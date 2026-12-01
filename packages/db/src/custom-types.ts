import { customType } from 'drizzle-orm/pg-core';

// Postgres types drizzle-kit introspection cannot map on its own (docs/16):
//  - citext: case-insensitive text (emails). Treated as string in the ORM.
//  - bytea: encrypted columns (*_enc: national id, IBAN, licence number) — PDPL at rest.
export const citext = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'citext';
  },
});

export const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea';
  },
});
