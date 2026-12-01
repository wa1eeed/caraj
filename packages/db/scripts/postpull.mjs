// Normalise the drizzle-kit introspection output so it is valid TypeScript.
// Deterministic + idempotent: `drizzle:check` re-runs pull + this and asserts no git diff.
// Fixes two known drizzle-kit limitations (see docs/16, packages/db/src/custom-types.ts):
//   1) unmapped column types emitted as unknown("col")  -> citext / bytea
//   2) function-call column defaults emitted as raw TS   -> wrapped in sql`...`
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'generated', 'schema.ts');
let s = readFileSync(file, 'utf8');

// 1) import the custom types (idempotent)
const importLine = "import { citext, bytea } from '../custom-types';";
if (!s.includes(importLine)) {
  s = s.replace(/(import \{ sql \} from "drizzle-orm"\n)/, `$1${importLine}\n`);
}

// 2) unknown("col") -> bytea("col") for *_enc, else citext("col")
s = s.replace(/unknown\("([a-z_]+)"\)/g, (_m, col) =>
  col.endsWith('_enc') ? `bytea("${col}")` : `citext("${col}")`,
);

// 3) wrap raw function-call defaults in sql`` and unescape \'
s = s.replace(
  /\.default\(app\.next_code\(\\'([A-Z]{2})\\'::text\)\)/g,
  ".default(sql`app.next_code('$1'::text)`)",
);
s = s.replace(
  /\.default\(encode\(gen_random_bytes\((\d+)\), \\'hex\\'::text\)\)/g,
  ".default(sql`encode(gen_random_bytes($1), 'hex'::text)`)",
);

// empty-string default emitted as `.default(')` (e.g. audit_events.hash = ''::text)
s = s.replace(/\.default\('\)/g, ".default('')");

// 4) empty-array defaults ('{}'::T[]) mis-generated as .default([""]) -> .default([])
s = s.replace(/\.default\(\[""\]\)/g, '.default([])');

// 5) generated artifact: cross-table FK callbacks defeat strict circular inference.
//    Suppress type-checking of this machine file only; hand-written code stays strict.
if (!s.startsWith('// @ts-nocheck')) s = `// @ts-nocheck\n/* eslint-disable */\n${s}`;

writeFileSync(file, s);

// relations.ts: same generated-artifact treatment
const relFile = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'generated', 'relations.ts');
let rel = readFileSync(relFile, 'utf8');
if (!rel.startsWith('// @ts-nocheck')) {
  writeFileSync(relFile, `// @ts-nocheck\n/* eslint-disable */\n${rel}`);
}

// safety: every remaining escaped-quote must live inside a sql`` template literal,
// and no unmapped unknown() may survive.
const offenders = s
  .split('\n')
  .map((line, i) => ({ line, n: i + 1 }))
  .filter(({ line }) => (line.includes("\\'") && !line.includes('sql`')) || line.includes('unknown('));
if (offenders.length) {
  console.error('postpull: unhandled introspection artifact(s):');
  for (const o of offenders) console.error(`  L${o.n}: ${o.line.trim()}`);
  process.exit(1);
}
console.log('postpull: schema.ts normalized (citext/bytea + sql`` defaults)');
