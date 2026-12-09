/**
 * Writes a migration for everything schema push created in development but no
 * migration ever built.
 *
 * Why this exists: `npm run verify:migrations` compares a from-scratch migrate
 * against the development database and lists the gap. Closing that gap by hand
 * means transcribing dozens of CREATE TABLE statements, so this reads the real
 * definitions out of Postgres instead — columns, defaults, primary keys,
 * foreign keys, indexes and any enum types they depend on.
 *
 * It only READS the development database. The output is a file under
 * src/migrations; nothing is applied.
 *
 *   npx tsx scripts/generate-catchup-migration.ts <table> [<table> …]
 *                                                 [--column table.column …]
 *
 * Every statement is written to be safely re-runnable (IF NOT EXISTS), because
 * databases that were pushed already have these objects and must treat the
 * migration as a no-op.
 */
import 'dotenv/config'

import { writeFileSync } from 'node:fs'
import { Client } from 'pg'

const args = process.argv.slice(2)
const tables: string[] = []
const columns: string[] = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--column') columns.push(args[++i]!)
  else tables.push(args[i]!)
}

if (!tables.length && !columns.length) {
  console.error('Pass at least one table name, or --column table.column.')
  process.exit(1)
}

type Col = {
  column_name: string
  default_expr: null | string
  not_null: boolean
  type_name: string
}

const run = async () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()

  const enums = new Set<string>()
  const ups: string[] = []
  const downs: string[] = []

  /** Enum types are shared, so collect them and emit the CREATEs first. */
  const noteEnum = async (typeName: string) => {
    const bare = typeName.replace(/\[\]$/, '').replace(/^public\./, '').replace(/"/g, '')
    const { rows } = await db.query<{ label: string }>(
      `SELECT e.enumlabel AS label
         FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
        WHERE t.typname = $1 ORDER BY e.enumsortorder`,
      [bare],
    )
    if (rows.length) {
      enums.add(
        `  DO $$ BEGIN\n` +
          `    CREATE TYPE "public"."${bare}" AS ENUM(${rows.map((r) => `'${r.label}'`).join(', ')});\n` +
          `  EXCEPTION WHEN duplicate_object THEN NULL;\n` +
          `  END $$;`,
      )
    }
  }

  const columnsOf = async (table: string, only?: string) => {
    const { rows } = await db.query<Col>(
      `SELECT a.attname                                   AS column_name,
              format_type(a.atttypid, a.atttypmod)        AS type_name,
              a.attnotnull                                AS not_null,
              pg_get_expr(d.adbin, d.adrelid)             AS default_expr
         FROM pg_attribute a
         JOIN pg_class c      ON c.oid = a.attrelid
         JOIN pg_namespace n  ON n.oid = c.relnamespace
         LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
        WHERE n.nspname = 'public' AND c.relname = $1
          AND a.attnum > 0 AND NOT a.attisdropped
          ${only ? 'AND a.attname = $2' : ''}
        ORDER BY a.attnum`,
      only ? [table, only] : [table],
    )
    for (const col of rows) {
      if (!/^(integer|bigint|smallint|boolean|numeric|real|double|character|text|varchar|timestamp|date|time|uuid|json|jsonb|bytea|serial)/i.test(col.type_name)) {
        await noteEnum(col.type_name)
      }
    }
    return rows
  }

  /**
   * A `DEFAULT nextval(...)` means the column is really a serial. Copying that
   * default literally produces a table whose default points at a sequence the
   * migration never creates, and the CREATE TABLE fails with
   * `relation "…_id_seq" does not exist`. Emitting `serial` instead makes
   * Postgres create the sequence and wire up the default itself.
   */
  const render = (col: Col) => {
    const serial = col.default_expr?.startsWith('nextval(')
    const type = serial
      ? col.type_name === 'bigint'
        ? 'bigserial'
        : 'serial'
      : col.type_name
    return (
      `"${col.column_name}" ${type}` +
      (col.default_expr && !serial ? ` DEFAULT ${col.default_expr}` : '') +
      (col.not_null && !serial ? ' NOT NULL' : '')
    )
  }

  for (const table of tables) {
    const cols = await columnsOf(table)
    if (!cols.length) {
      console.error(`skipping ${table}: not found in the development database`)
      continue
    }

    // Primary key inline; every other constraint is added afterwards so the
    // order the tables are created in cannot matter.
    const { rows: cons } = await db.query<{ def: string; name: string; type: string }>(
      `SELECT conname AS name, contype AS type, pg_get_constraintdef(oid) AS def
         FROM pg_constraint
        WHERE conrelid = $1::regclass ORDER BY contype`,
      [`public."${table}"`],
    )
    const pk = cons.find((c) => c.type === 'p')

    ups.push(
      `  CREATE TABLE IF NOT EXISTS "${table}" (\n` +
        [...cols.map((c) => '    ' + render(c)), ...(pk ? [`    CONSTRAINT "${pk.name}" ${pk.def}`] : [])].join(',\n') +
        `\n  );`,
    )

    for (const c of cons.filter((c) => c.type !== 'p')) {
      ups.push(
        `  DO $$ BEGIN\n` +
          `    ALTER TABLE "${table}" ADD CONSTRAINT "${c.name}" ${c.def};\n` +
          `  EXCEPTION WHEN duplicate_object THEN NULL;\n` +
          `  END $$;`,
      )
    }

    const { rows: idx } = await db.query<{ def: string }>(
      `SELECT indexdef AS def FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = $1
          AND indexname NOT IN (SELECT conname FROM pg_constraint WHERE conrelid = $2::regclass)`,
      [table, `public."${table}"`],
    )
    idx.forEach((i) => ups.push('  ' + i.def.replace(/^CREATE (UNIQUE )?INDEX /, 'CREATE $1INDEX IF NOT EXISTS ') + ';'))

    downs.push(`  DROP TABLE IF EXISTS "${table}" CASCADE;`)
  }

  for (const spec of columns) {
    const [table, column] = spec.split('.')
    const [col] = await columnsOf(table!, column!)
    if (!col) {
      console.error(`skipping ${spec}: not found in the development database`)
      continue
    }
    ups.push(`  ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS ${render(col)};`)
    downs.push(`  ALTER TABLE "${table}" DROP COLUMN IF EXISTS "${column}";`)
  }

  await db.end()

  const stamp = new Date()
    .toISOString()
    .replace(/[-:T]/g, '')
    .slice(0, 14)
    .replace(/(\d{8})(\d{6})/, '$1_$2')
  const name = `${stamp}_catch_up_pushed_schema`
  const body = [...enums, ...ups].join('\n\n')

  const file = `import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Catch-up migration — generated by scripts/generate-catchup-migration.ts.
 *
 * These tables and columns existed only in databases that schema push had
 * touched: the videoGallery and glossaryLetterGrid block tables, the Header and
 * Footer link tables, researchLibrary articles, the Settings YouTube fields and
 * two block options. No migration ever created them, so a deploy built the
 * schema without them and those blocks would fail at runtime.
 *
 * Every statement is idempotent, so this is a no-op on a pushed database and
 * does the real work only on one built from migrations.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql\`
${body}\`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql\`
${downs.join('\n')}\`)
}
`

  writeFileSync(`src/migrations/${name}.ts`, file)
  console.log(`wrote src/migrations/${name}.ts`)
  console.log(`enum types: ${enums.size}, statements: ${ups.length}, down: ${downs.length}`)
  console.log(`\nAdd it to src/migrations/index.ts, then run: npm run verify:migrations`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
