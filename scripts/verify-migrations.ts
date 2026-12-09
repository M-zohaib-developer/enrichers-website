/**
 * Proves the committed migrations can build the schema from nothing.
 *
 * Why this exists: in development the schema is *pushed* (drizzle diffs the
 * config against the database and alters it in place), so dev tables can be
 * correct while the migrations are incomplete — the failure only shows up on a
 * production deploy, where push is off and `payload migrate` is the only thing
 * that creates tables. This runs the real migrations against a throwaway
 * database and checks the result, so that gap is caught here instead of there.
 *
 * It never touches the development database: it creates a scratch database,
 * migrates it, counts what appeared, then drops it.
 *
 *   npx tsx scripts/verify-migrations.ts
 */
import 'dotenv/config'

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { Client } from 'pg'

const execFileAsync = promisify(execFile)

/** Tables the application itself owns — Payload's own internals are extra. */
const REQUIRED_TABLES = [
  'users',
  'users_sessions',
  'media',
  'header',
  'header_nav_items',
  'header_nav_items_groups',
  'header_nav_items_groups_items',
  'footer',
  'footer_trade_invest_links',
  'footer_the_group_links',
  'footer_insights_learning_links',
  'footer_company_links',
  'footer_regulation_links',
  'footer_legal_paragraphs',
  'footer_bottom_links',
  'pages',
  'pages_blocks_market_hero',
  'pages_blocks_licensing_credentials',
  'pages_blocks_account_faq',
  'pages_blocks_ready_when_you_are',
  'payload_migrations',
]

const SCRATCH_DB = 'enrichers_migrate_check'

/**
 * Tables that exist in the development database but must NOT be rebuilt.
 *
 * These are the leftovers of the old Header/Footer field shape and the old
 * researchLibrary articles array. `tablesFilter` in payload.config.ts hides
 * them from drizzle so the dev push stops asking whether a restructure is a
 * rename; they are empty and no longer in the config, so a database built from
 * migrations is CORRECT to be missing them. Without this list the schema
 * comparison below would report them as a gap forever.
 */
const IGNORED_TABLES = new Set([
  'footer_offices',
  'header_about_links',
  'header_direct_links',
  'header_the_group_links',
  'header_trade_invest_links',
  'pages_blocks_research_library_articles',
])

const adminUrl = (base: URL) => {
  // Connect to the default maintenance database to CREATE/DROP the scratch one;
  // you cannot drop a database you are currently connected to.
  const u = new URL(base.toString())
  u.pathname = '/postgres'
  return u.toString()
}

const scratchUrl = (base: URL) => {
  const u = new URL(base.toString())
  u.pathname = `/${SCRATCH_DB}`
  return u.toString()
}

const run = async () => {
  if (!process.env.DATABASE_URL) {
    console.error('FAIL: DATABASE_URL is not set.')
    process.exit(1)
  }
  const base = new URL(process.env.DATABASE_URL)

  const admin = new Client({ connectionString: adminUrl(base) })
  await admin.connect()

  console.log(`creating scratch database "${SCRATCH_DB}"…`)
  await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH_DB}`)
  await admin.query(`CREATE DATABASE ${SCRATCH_DB}`)

  let failed = false

  try {
    console.log('running `payload migrate` against it…\n')
    const { stdout, stderr } = await execFileAsync(
      'npx',
      ['payload', 'migrate'],
      {
        env: {
          ...process.env,
          DATABASE_URL: scratchUrl(base),
          // Force the migrate path rather than the dev push path.
          NODE_ENV: 'production',
          NODE_OPTIONS: '--no-deprecation',
        },
        maxBuffer: 20 * 1024 * 1024,
      },
    )
    const out = (stdout + stderr).replace(/\u001b\[[0-9;?]*[a-zA-Z]/g, '')
    out
      .split('\n')
      .filter((l) => /migrat|Done|error/i.test(l))
      .slice(0, 12)
      .forEach((l) => console.log('   ' + l.trim()))

    const check = new Client({ connectionString: scratchUrl(base) })
    await check.connect()
    const { rows } = await check.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    )
    const present = new Set(rows.map((r) => r.table_name))

    const missing = REQUIRED_TABLES.filter((t) => !present.has(t))

    /**
     * The fixed REQUIRED_TABLES list above only catches a catastrophe. The real
     * check is this one: compare the migrated schema against the development
     * database, which schema push keeps in step with the Payload config. Any
     * table or column that exists in dev but not here reached dev through push
     * and has no migration — exactly the gap that only shows up on deploy.
     */
    const columnQuery = `SELECT table_name || '.' || column_name AS id
        FROM information_schema.columns WHERE table_schema = 'public'`
    const { rows: builtCols } = await check.query<{ id: string }>(columnQuery)

    const dev = new Client({ connectionString: base.toString() })
    await dev.connect()
    const { rows: devTables } = await dev.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    )
    const { rows: devCols } = await dev.query<{ id: string }>(columnQuery)
    await dev.end()

    const builtColSet = new Set(builtCols.map((c) => c.id))
    const tableGap = devTables
      .map((t) => t.table_name)
      .filter((t) => !present.has(t) && !IGNORED_TABLES.has(t))
      .sort()
    const columnGap = devCols
      .map((c) => c.id)
      // Columns of an entirely missing table would just repeat the table gap.
      .filter((id) => !builtColSet.has(id) && present.has(id.split('.')[0]!))
      .sort()

    if (tableGap.length || columnGap.length) {
      console.error(
        `\nFAIL: the development database has ${tableGap.length} table(s) and ` +
          `${columnGap.length} column(s) that the migrations do not build.`,
      )
      console.error('These only exist because of schema push. A deploy would miss them.\n')
      tableGap.forEach((t) => console.error('   missing table  - ' + t))
      columnGap.forEach((c) => console.error('   missing column - ' + c))
      failed = true
    } else {
      console.log('\nschema match   : migrated schema equals the development schema')
    }

    const { rows: applied } = await check.query<{ name: string }>(
      `SELECT name FROM payload_migrations ORDER BY name`,
    )

    /**
     * Idempotency check for the newest migration.
     *
     * A catch-up migration has to run against databases that already contain
     * the objects it creates — development and production both got them from
     * schema push. Forgetting one IF NOT EXISTS would pass the from-scratch
     * test above and still fail on deploy.
     *
     * Deleting its row and running `payload migrate` again reproduces exactly
     * that situation: the schema is already complete, and the file runs over
     * the top of it.
     */
    const newest = applied.at(-1)?.name
    if (newest) {
      await check.query(`DELETE FROM payload_migrations WHERE name = $1`, [newest])
      try {
        await execFileAsync('npx', ['payload', 'migrate'], {
          env: {
            ...process.env,
            DATABASE_URL: scratchUrl(base),
            NODE_ENV: 'production',
            NODE_OPTIONS: '--no-deprecation',
          },
          maxBuffer: 20 * 1024 * 1024,
        })
        console.log(`re-run safe    : ${newest} is idempotent`)
      } catch (err) {
        const o = err as { stderr?: string; stdout?: string }
        console.error(`\nFAIL: ${newest} is not safe to re-run on a database that`)
        console.error('already has these objects — a deploy would abort here.')
        console.error(`${o?.stdout ?? ''}${o?.stderr ?? ''}`.replace(/\[[0-9;?]*[a-zA-Z]/g, '').slice(0, 2000))
        failed = true
      }
    }

    await check.end()

    console.log(`\ntables created : ${present.size}`)
    console.log(`migrations ran : ${applied.map((a) => a.name).join(', ') || '(none)'}`)

    if (missing.length) {
      console.error(`\nFAIL: ${missing.length} expected table(s) missing:`)
      missing.forEach((m) => console.error('   - ' + m))
      failed = true
    } else {
      console.log(`\nPASS — all ${REQUIRED_TABLES.length} required tables built from migrations alone.`)
    }
  } catch (err) {
    console.error('\nFAIL: migrate errored.')
    console.error(err instanceof Error ? err.message : err)
    // `exec` rejects with a message that is only "Command failed: npx payload
    // migrate" — the Postgres error itself lands on the error's stdout/stderr
    // and was being thrown away, which made a failed run impossible to
    // diagnose without re-running the migration by hand.
    const output = err as { stderr?: string; stdout?: string }
    const detail = `${output?.stdout ?? ''}${output?.stderr ?? ''}`
      .replace(/\[[0-9;?]*[a-zA-Z]/g, '')
      .trim()
    if (detail) {
      console.error('\n--- migrate output ---')
      console.error(detail)
    }
    failed = true
  } finally {
    console.log(`\ndropping scratch database "${SCRATCH_DB}"…`)
    await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH_DB}`)
    await admin.end()
  }

  process.exit(failed ? 1 : 0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
