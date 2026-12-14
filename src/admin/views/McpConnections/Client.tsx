'use client'

import React, { useState } from 'react'

/**
 * The MCP Connections screen.
 *
 * Written for a non-technical reader: what the connection does, the one
 * address to paste, per-client setup, and a list of connections that can be
 * revoked. Styling lives in src/app/(payload)/custom.scss — Tailwind does not
 * compile in the Payload admin bundle.
 */

type Connection = {
  createdAt: string
  description: null | string
  id: string
  label: null | string
}

type Props = {
  connections: Connection[]
  endpoint: string
  ownerEmail: string
  tools: Array<{ description: string; name: string }>
}

type ClientId = 'chatgpt' | 'claude' | 'claude-code' | 'cursor'

const CLIENTS: Array<{ id: ClientId; label: string }> = [
  { id: 'claude', label: 'Claude' },
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'chatgpt', label: 'ChatGPT' },
]

const jsonConfig = (endpoint: string) =>
  JSON.stringify(
    {
      mcpServers: {
        enrichers: {
          headers: { Authorization: 'Bearer YOUR_KEY_HERE' },
          type: 'http',
          url: endpoint,
        },
      },
    },
    null,
    2,
  )

const cliCommand = (endpoint: string) =>
  `claude mcp add --transport http enrichers ${endpoint} \\\n  --header "Authorization: Bearer YOUR_KEY_HERE"`

/** True for an address no hosted AI service can reach from the outside. */
const isLocal = (endpoint: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(endpoint)

const LocalWarning: React.FC<{ endpoint: string }> = ({ endpoint }) =>
  isLocal(endpoint) ? (
    <p className="mcp__warn">
      The address above is <code>localhost</code>, which only exists on this computer. A hosted AI
      service connects from its own servers and cannot reach it, so this tab will not work until the
      site is deployed to a public <code>https://</code> address. Use the{' '}
      <strong>Claude Code</strong> tab to test locally.
    </p>
  ) : null

const Steps: React.FC<{ client: ClientId; endpoint: string }> = ({ client, endpoint }) => {
  if (client === 'claude') {
    return (
      <>
        <LocalWarning endpoint={endpoint} />
        <ol className="mcp__steps">
          <li>
            In Claude, open <strong>Settings → Connectors</strong>, then <strong>+ Add</strong> →{' '}
            <strong>Add custom connector</strong>. (On Team and Enterprise plans an owner adds it in
            the organisation settings instead.)
          </li>
          <li>
            Step 1 of 2 asks for one thing, <strong>Server URL</strong>. Paste the address above and
            continue — there is no name box on this step.
          </li>
          <li>
            On step 2, give it a name: <strong>Enrichers CMS</strong>.
          </li>
          <li>
            For the sign-in method choose <strong>API key</strong> — not OAuth, and not No sign-in.
          </li>
          <li>
            Paste your key on its own. <strong>Do not type the word Bearer in front of it.</strong>{' '}
            Then set <strong>Send as</strong> to <code>Authorization: Bearer</code>, which adds that
            word for you. Typing it yourself sends it twice and the connection is refused.
          </li>
          <li>Save, then turn the connector on inside a chat before you ask it anything.</li>
          <li>
            Test it with: <em>&ldquo;List the Enrichers layout blocks.&rdquo;</em>
          </li>
        </ol>
      </>
    )
  }
  if (client === 'claude-code') {
    return (
      <>
        <ol className="mcp__steps">
          <li>
            This is the terminal tool, and it runs on your own machine — so it works with a{' '}
            <code>localhost</code> address as well as a live one.
          </li>
          <li>Make sure the site is running, then run the command below in the project folder.</li>
          <li>
            Replace <code>YOUR_KEY_HERE</code> with your key.
          </li>
          <li>
            Check it with <code>claude mcp list</code> — it should say{' '}
            <strong>enrichers: connected</strong>.
          </li>
        </ol>
        <pre className="mcp__code">{cliCommand(endpoint)}</pre>
        <p className="mcp__p mcp__muted">
          Add <code>--scope project</code> to share the connection with the rest of the team through
          the repository. Leave it off and the key stays on your machine only, which is what you
          want for a personal key.
        </p>
      </>
    )
  }
  if (client === 'cursor') {
    return (
      <>
        <LocalWarning endpoint={endpoint} />
        <ol className="mcp__steps">
          <li>
            In your project create the file <code>.cursor/mcp.json</code> (or edit the global one
            from <strong>Settings → MCP</strong>).
          </li>
          <li>
            Paste the block below and replace <code>YOUR_KEY_HERE</code> with your key.
          </li>
          <li>Reopen Cursor and check the server shows as connected.</li>
        </ol>
        <pre className="mcp__code">{jsonConfig(endpoint)}</pre>
        <p className="mcp__p mcp__muted">
          <code>.cursor/mcp.json</code> holds your key in plain text. Add it to{' '}
          <code>.gitignore</code> so it never reaches the repository.
        </p>
      </>
    )
  }
  return (
    <>
      <p className="mcp__warn">
        ChatGPT cannot connect to this server yet, and no setting on either side changes that.
      </p>
      <p className="mcp__p">
        When you add a custom MCP server, ChatGPT offers only <strong>OAuth</strong> or{' '}
        <strong>No authentication</strong>. There is no box for an API key or a custom header. This
        server identifies you by your key, so &ldquo;No authentication&rdquo; is refused, and OAuth
        is a sign-in system the CMS does not run.
      </p>
      <p className="mcp__p">
        Two honest options. Use <strong>Claude</strong> or <strong>Cursor</strong> today — both
        accept a key. Or ask the development team to add OAuth to the CMS, which is a real piece of
        work, not a setting. Nothing here is a fault in your setup, so please do not spend time
        hunting for a missing checkbox.
      </p>
      <p className="mcp__p mcp__muted">
        Custom MCP servers in ChatGPT also need a paid plan (Pro, Team, Enterprise or Edu) and, on
        personal plans, Developer mode switched on in advanced settings.
      </p>
    </>
  )
}

export const McpConnectionsClient: React.FC<Props> = ({
  connections,
  endpoint,
  ownerEmail,
  tools,
}) => {
  const [client, setClient] = useState<ClientId>('claude')
  const [rows, setRows] = useState<Connection[]>(connections)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<null | string>(null)
  /** Shown exactly once, right after creation — the key is never readable again. */
  const [freshKey, setFreshKey] = useState<null | string>(null)
  const [verified, setVerified] = useState<null | string>(null)

  const create = async () => {
    setBusy(true)
    setError(null)
    setVerified(null)
    try {
      // Generated in the browser, the same way Payload's own API-key field
      // does it, then sent once. The server stores only a hashed index, so
      // this value cannot be recovered later.
      const apiKey = crypto.randomUUID()
      const res = await fetch('/api/payload-mcp-api-keys', {
        body: JSON.stringify({ apiKey, enableAPIKey: true, label: label.trim() || 'My connection' }),
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body?.errors?.[0]?.message || 'Could not create the connection.')
      setFreshKey(apiKey)
      setRows((prev) => [
        {
          createdAt: body?.doc?.createdAt ?? new Date().toISOString(),
          description: null,
          id: String(body?.doc?.id),
          label: body?.doc?.label ?? label,
        },
        ...prev,
      ])
      setLabel('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the connection.')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (id: string) => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/payload-mcp-api-keys/${id}`, {
        credentials: 'include',
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Could not revoke that connection.')
      setRows((prev) => prev.filter((r) => r.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not revoke that connection.')
    } finally {
      setBusy(false)
    }
  }

  /**
   * Only ever reports a status it has actually observed. This can only run
   * while the newly created key is still in memory, which is why there is no
   * status column on the list below — the server cannot read a key back to
   * test it.
   */
  const testConnection = async () => {
    if (!freshKey) return
    setBusy(true)
    setVerified(null)
    try {
      const res = await fetch('/api/mcp', {
        body: JSON.stringify({ id: 1, jsonrpc: '2.0', method: 'tools/list', params: {} }),
        headers: {
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${freshKey}`,
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })
      setVerified(
        res.ok
          ? 'Connected — the key works and tools were listed.'
          : `Not connected — the server answered ${res.status}.`,
      )
    } catch {
      setVerified('Not connected — the request could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mcp">
      <header className="mcp__head">
        <h1 className="mcp__title">MCP Connections</h1>
        <p className="mcp__intro">
          A connection lets an AI assistant — Claude, Claude Code or Cursor — read this
          website&apos;s pages and write new ones for you, by talking to the CMS directly. You stay
          in control: anything the AI writes is saved as a <strong>draft</strong> for you to review.
          It can never publish a page, approve a page or delete anything.
        </p>
      </header>

      <section className="mcp__panel">
        <h2 className="mcp__h2">1. The address</h2>
        <p className="mcp__p">Paste this into your AI tool when it asks for the MCP server URL.</p>
        <code className="mcp__endpoint">{endpoint}</code>
      </section>

      <section className="mcp__panel">
        <h2 className="mcp__h2">2. Your key</h2>
        <p className="mcp__p">
          A key is personal: it acts as <strong>{ownerEmail}</strong> and can only do what that
          account is allowed to do. Never share it, and never paste it into a website or a public
          document. Create a separate key for each tool so you can switch one off on its own.
        </p>

        <div className="mcp__create">
          <input
            className="mcp__input"
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Name this connection, e.g. Claude on my laptop"
            value={label}
          />
          <button className="mcp__btn" disabled={busy} onClick={create} type="button">
            Create connection
          </button>
        </div>

        {error ? <p className="mcp__error">{error}</p> : null}

        {freshKey ? (
          <div className="mcp__key">
            <p className="mcp__key-warn">
              Copy this key now — it is shown once and cannot be retrieved later.
            </p>
            <code className="mcp__key-value">{freshKey}</code>
            <div className="mcp__key-actions">
              <button
                className="mcp__btn mcp__btn--ghost"
                onClick={() => navigator.clipboard?.writeText(freshKey)}
                type="button"
              >
                Copy key
              </button>
              <button className="mcp__btn mcp__btn--ghost" disabled={busy} onClick={testConnection} type="button">
                Test connection
              </button>
            </div>
            {verified ? <p className="mcp__verified">{verified}</p> : null}
          </div>
        ) : null}
      </section>

      <section className="mcp__panel">
        <h2 className="mcp__h2">3. Set up your AI tool</h2>
        <div className="mcp__tabs">
          {CLIENTS.map((c) => (
            <button
              className={`mcp__tab${client === c.id ? ' mcp__tab--on' : ''}`}
              key={c.id}
              onClick={() => setClient(c.id)}
              type="button"
            >
              {c.label}
            </button>
          ))}
        </div>
        <Steps client={client} endpoint={endpoint} />
      </section>

      <section className="mcp__panel">
        <h2 className="mcp__h2">Your connections</h2>
        {rows.length === 0 ? (
          <p className="mcp__p">You have no connections yet.</p>
        ) : (
          <ul className="mcp__list">
            {rows.map((r) => (
              <li className="mcp__row" key={r.id}>
                <div>
                  <strong>{r.label || 'Unnamed connection'}</strong>
                  <span className="mcp__muted">
                    {' '}
                    created {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <button
                  className="mcp__btn mcp__btn--danger"
                  disabled={busy}
                  onClick={() => revoke(r.id)}
                  type="button"
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mcp__muted">
          Revoking takes effect immediately — the AI tool loses access on its next request.
        </p>
      </section>

      <section className="mcp__panel">
        <h2 className="mcp__h2">What the AI can do</h2>
        <ul className="mcp__tools">
          {tools.map((t) => (
            <li key={t.name}>
              <code>{t.name}</code>
              <span>{t.description}</span>
            </li>
          ))}
        </ul>
        <p className="mcp__p">
          It can also read pages and media, and read the header and footer. Images it adds go
          into the media library as ordinary uploads — JPEG, PNG, WebP, AVIF or GIF, up to 8 MB,
          no SVG. It <strong>cannot</strong> publish, approve, delete anything, edit a page that
          is already live, build or change a form, see who receives form notifications, read user
          accounts, or read the email/SMTP and API-key settings.
        </p>
      </section>
    </div>
  )
}
