/**
 * Audit logging for MCP traffic.
 *
 * Two sources, because neither one sees the whole picture:
 *
 *  - `mcpAuditEvent` is wired to the plugin's `handlerOptions.onEvent`. It sees
 *    every JSON-RPC call and its outcome, but mcp-handler's event payload
 *    carries no user — authentication happens further in.
 *  - `logMcpAction` is called from our own tools and from `overrideResponse` on
 *    the built-in collection tools, where `req.user` is populated.
 *
 * Nothing here writes a new table. Entries go to the Payload logger with a
 * `[mcp-audit]` prefix, so they land in the same place as the rest of the
 * server log and need no migration.
 */
import type { PayloadRequest } from 'payload'

/** Keys whose values must never reach a log line, matched case-insensitively. */
const SECRET_KEY = /(api[-_]?key|authorization|cookie|pass(word)?|secret|smtp(user|pass)|token)/i

/**
 * Shallow-redacts an arguments object for logging and caps its size.
 *
 * Tool arguments are mostly page content, which is not sensitive — but the
 * same channel carries Settings updates, so anything that looks like a
 * credential is replaced rather than trusted to be harmless.
 */
export const redact = (value: unknown, depth = 0): unknown => {
  if (depth > 4) return '[deep]'
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        SECRET_KEY.test(k) ? '[redacted]' : redact(v, depth + 1),
      ]),
    )
  }
  if (typeof value === 'string') return value.length > 300 ? `${value.slice(0, 300)}…` : value
  return value
}

type ActionLog = {
  collection?: string
  /** Free-text outcome detail. Never pass raw request data here. */
  detail?: string
  documentId?: number | string
  req: PayloadRequest
  success: boolean
  tool: string
}

export const logMcpAction = ({
  collection,
  detail,
  documentId,
  req,
  success,
  tool,
}: ActionLog): void => {
  const user = req.user as { email?: string; id?: number | string } | null | undefined
  const line = {
    at: new Date().toISOString(),
    collection,
    detail,
    documentId,
    outcome: success ? 'success' : 'failure',
    tool,
    // The user's email is the whole point of the audit trail — it is the only
    // way to tell which customer's key did something. No other user field is
    // logged.
    user: user?.email ?? 'unknown',
    userId: user?.id ?? null,
  }
  const log = success ? req.payload.logger.info : req.payload.logger.warn
  log.call(req.payload.logger, `[mcp-audit] ${JSON.stringify(line)}`)
}

type HandlerEvent = {
  duration?: number
  error?: Error | string
  method?: string
  parameters?: unknown
  status?: string
  type: string
}

/**
 * `handlerOptions.onEvent` receives this for every request. It runs outside a
 * Payload request context, so it logs to the console rather than the Payload
 * logger.
 */
export const mcpAuditEvent = (event: unknown): void => {
  const e = event as HandlerEvent
  if (e?.type !== 'REQUEST_COMPLETED' && e?.type !== 'ERROR') return

  const line =
    e.type === 'ERROR'
      ? {
          at: new Date().toISOString(),
          outcome: 'error',
          // Error objects can carry a message only; never spread the error,
          // which on an auth failure can hold the submitted key.
          reason: typeof e.error === 'string' ? e.error : e.error?.message,
          type: e.type,
        }
      : {
          at: new Date().toISOString(),
          durationMs: e.duration,
          method: e.method,
          outcome: e.status,
          params: redact(e.parameters),
          type: e.type,
        }

  console.info(`[mcp-audit] ${JSON.stringify(line)}`)
}
