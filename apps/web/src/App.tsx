
import { useEffect, useState } from 'react'
import TdCsvImporter from './TdCsvImporter'
import BasketReview from './BasketReview'

type PositionDraft = {
  symbol: string
  name: string
  instrumentType: 'STOCK' | 'ETF'
  exchange: string
  currency: string
  quantity: string
  marketValue: string
  portfolioWeight: string
  shareClass: string
  isCdr: boolean
}

type SavedPosition = {
  id: string
  quantity: number | null
  marketValue: number | null
  portfolioWeight: number | null
  accountType: string | null
  currency: string | null
  instrument: {
    symbol: string
    name: string
    instrumentType: string
    exchange: string | null
  }
}

type Snapshot = {
  id: string
  name: string | null
  asOfDate: string
  source: string | null
  notes: string | null
  positions: SavedPosition[]
}

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

function emptyPosition(): PositionDraft {
  return {
    symbol: '',
    name: '',
    instrumentType: 'STOCK',
    exchange: 'NASDAQ',
    currency: 'USD',
    quantity: '',
    marketValue: '',
    portfolioWeight: '',
    shareClass: '',
    isCdr: false,
  }
}

function localDate() {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000)
    .toISOString()
    .slice(0, 10)
}

function formatNumber(value: number | null | undefined) {
  if (value == null) return '—'
  return value.toLocaleString(undefined, {
    maximumFractionDigits: 4,
  })
}

function App() {
  const [apiBase, setApiBase] = useState(API_BASE)
  const [screen, setScreen] = useState<'portfolio' | 'baskets'>('portfolio')
  const [accountType, setAccountType] = useState<'TFSA' | 'RRSP'>('TFSA')
  const [asOfDate, setAsOfDate] = useState(localDate())
  const [snapshotName, setSnapshotName] = useState('')
  const [source, setSource] = useState('')
  const [notes, setNotes] = useState('')
  const [positions, setPositions] = useState<PositionDraft[]>([
    emptyPosition(),
  ])

  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadSnapshots() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${apiBase.replace(/\/$/, '')}/portfolio/snapshots`,
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not load portfolio snapshots.')
      }

      setSnapshots(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the API.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadSnapshots()
    // Initial load only. Use Refresh to reload manually.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function updatePosition(
    index: number,
    field: keyof PositionDraft,
    value: string | boolean,
  ) {
    setPositions((current) =>
      current.map((position, positionIndex) =>
        positionIndex === index
          ? { ...position, [field]: value }
          : position,
      ),
    )
  }

  function addPosition() {
    setPositions((current) => [...current, emptyPosition()])
  }

  function removePosition(index: number) {
    setPositions((current) =>
      current.length === 1
        ? current
        : current.filter((_, i) => i !== index),
    )
  }

  async function saveSnapshot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const cleanedPositions = positions.map((position) => ({
      symbol: position.symbol.trim().toUpperCase(),
      name: position.name.trim(),
      instrumentType: position.instrumentType,
      exchange: position.exchange.trim().toUpperCase(),
      currency: position.currency.trim().toUpperCase(),
      accountType,
      ...(position.quantity.trim()
        ? { quantity: Number(position.quantity) }
        : {}),
      ...(position.marketValue.trim()
        ? { marketValue: Number(position.marketValue) }
        : {}),
      ...(position.portfolioWeight.trim()
        ? { portfolioWeight: Number(position.portfolioWeight) }
        : {}),
      ...(position.shareClass.trim()
        ? { shareClass: position.shareClass.trim() }
        : {}),
      ...(position.isCdr ? { isCdr: true } : {}),
    }))

    for (let i = 0; i < cleanedPositions.length; i++) {
      const position = cleanedPositions[i]

      if (
        !position.symbol ||
        !position.name ||
        !position.exchange ||
        !/^[A-Z]{3}$/.test(position.currency)
      ) {
        setError(
          `Position ${i + 1}: symbol, name, exchange and a valid 3-letter currency are required.`,
        )
        return
      }

      if (
        position.quantity === undefined &&
        position.marketValue === undefined
      ) {
        setError(
          `Position ${i + 1}: enter a quantity or market value.`,
        )
        return
      }

      if (
        (position.quantity !== undefined &&
          (!Number.isFinite(position.quantity) ||
            position.quantity < 0)) ||
        (position.marketValue !== undefined &&
          (!Number.isFinite(position.marketValue) ||
            position.marketValue < 0)) ||
        (position.portfolioWeight !== undefined &&
          (!Number.isFinite(position.portfolioWeight) ||
            position.portfolioWeight < 0))
      ) {
        setError(`Position ${i + 1}: numeric values must be valid and non-negative.`)
        return
      }
    }

    if (!asOfDate) {
      setError('Select the snapshot date.')
      return
    }

    setSaving(true)

    try {
      const response = await fetch(
        `${apiBase.replace(/\/$/, '')}/portfolio/snapshots`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: snapshotName.trim() || undefined,
            asOfDate,
            source: source.trim() || undefined,
            notes: notes.trim() || undefined,
            positions: cleanedPositions,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not save the snapshot.')
      }

      setSuccess(
        `Snapshot saved. ${data.importedPositions} position(s) imported; ${data.createdInstruments} new instrument(s) created.`,
      )

      setSnapshotName('')
      setSource('')
      setNotes('')
      setPositions([emptyPosition()])

      await loadSnapshots()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save the snapshot.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="app">
      <style>{`
        * { box-sizing: border-box; }
        body {
          margin: 0;
          background: #f3f5f8;
          color: #172033;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        button, input, select, textarea { font: inherit; }
        .app { max-width: 1440px; margin: 0 auto; padding: 32px 24px 60px; }
        .topbar { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 28px; }
        .brand { font-size: 13px; font-weight: 800; letter-spacing: 2px; color: #52617a; }
        h1 { font-size: 30px; margin: 8px 0 6px; letter-spacing: -0.8px; }
        h2 { font-size: 19px; margin: 0 0 18px; }
        .subtitle { color: #68758a; margin: 0; font-size: 14px; }
        .panel { background: white; border: 1px solid #e1e6ee; border-radius: 14px; padding: 24px; margin-bottom: 22px; box-shadow: 0 3px 12px rgba(25,40,65,.035); }
        .panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
        .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
        .field label { color: #536178; font-size: 12px; font-weight: 700; }
        input, select, textarea {
          width: 100%; min-width: 0; border: 1px solid #d6dde7; border-radius: 8px;
          padding: 10px 11px; color: #172033; background: white; outline: none;
        }
        input:focus, select:focus, textarea:focus { border-color: #4268b2; box-shadow: 0 0 0 3px rgba(66,104,178,.12); }
        textarea { resize: vertical; min-height: 72px; }
        .account-toggle { display: flex; gap: 8px; }
        .account-toggle button { padding: 9px 18px; border-radius: 8px; border: 1px solid #d6dde7; background: white; color: #43516a; cursor: pointer; font-weight: 700; }
        .account-toggle button.active { color: white; background: #243f70; border-color: #243f70; }
        .position-card { border: 1px solid #e1e6ee; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
        .position-title { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-weight: 700; font-size: 13px; }
        .position-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .position-grid .wide { grid-column: span 2; }
        .check-row { display: flex; align-items: center; gap: 8px; color: #536178; font-size: 13px; margin-top: 12px; }
        .check-row input { width: auto; }
        .button { border: 0; border-radius: 8px; padding: 10px 16px; background: #243f70; color: white; cursor: pointer; font-weight: 700; }
        .button:hover { background: #1b3158; }
        .button:disabled { opacity: .55; cursor: not-allowed; }
        .button.secondary { background: #edf1f7; color: #31425e; }
        .button.danger { background: #fff0f0; color: #a33a3a; }
        .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
        .message { padding: 12px 14px; border-radius: 8px; margin: 14px 0; font-size: 14px; }
        .error { background: #fff0f0; color: #9b3030; border: 1px solid #f1caca; }
        .success { background: #edf8f0; color: #24633a; border: 1px solid #cbe8d2; }
        .api-row { display: flex; gap: 10px; align-items: end; }
        .api-row .field { flex: 1; }
        .muted { color: #78849a; font-size: 12px; }
        .snapshot { border: 1px solid #e1e6ee; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
        .snapshot-head { display: flex; justify-content: space-between; gap: 16px; align-items: start; }
        .snapshot-name { font-weight: 800; font-size: 15px; }
        .snapshot-meta { color: #6c7890; font-size: 12px; margin-top: 5px; }
        .pill { display: inline-block; background: #edf1f7; color: #40516e; padding: 5px 9px; border-radius: 20px; font-size: 11px; font-weight: 800; }
        .table-wrap { overflow-x: auto; margin-top: 14px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 600px; }
        th, td { text-align: left; padding: 9px 10px; border-top: 1px solid #edf0f4; white-space: nowrap; }
        th { color: #718098; font-size: 11px; }
        @media (max-width: 800px) {
          .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .position-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .app { padding: 22px 14px 40px; }
        }
        @media (max-width: 520px) {
          .grid, .position-grid { grid-template-columns: 1fr; }
          .position-grid .wide { grid-column: span 1; }
          .topbar, .snapshot-head { align-items: flex-start; flex-direction: column; }
          .panel { padding: 17px; }
          h1 { font-size: 25px; }
        }
      `}</style>

      <header className="topbar">
        <div>
          <div className="brand">SPDE · PORTFOLIO ENGINE</div>
          <h1>{screen === 'portfolio' ? 'Portfolio snapshots' : 'Basket review'}</h1>
          <p className="subtitle">
            {screen === 'portfolio'
              ? 'Import and review your TFSA and RRSP holdings.'
              : 'Verify instrument identity before authorizing a basket membership.'}
          </p>
        </div>
        <div className="actions" style={{ marginTop: 0 }}>
          <button
            className={'button ' + (screen === 'portfolio' ? '' : 'secondary')}
            type="button"
            onClick={() => setScreen('portfolio')}
          >
            Portfolio snapshots
          </button>
          <button
            className={'button ' + (screen === 'baskets' ? '' : 'secondary')}
            type="button"
            onClick={() => setScreen('baskets')}
          >
            Basket review
          </button>
        </div>
      </header>
      {screen === 'baskets' && <BasketReview apiBase={apiBase} />}
      {screen === 'portfolio' && (
        <>
      <TdCsvImporter
        apiBase={apiBase}
        onImported={loadSnapshots}
      />
      <section className="panel">
        <h2>API connection</h2>
        <div className="api-row">
          <div className="field">
            <label htmlFor="apiBase">API base URL</label>
            <input
              id="apiBase"
              value={apiBase}
              onChange={(event) => setApiBase(event.target.value)}
              placeholder="http://localhost:3000/api"
            />
          </div>
          <button
            className="button secondary"
            type="button"
            onClick={() => void loadSnapshots()}
            disabled={loading}
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
        <p className="muted">
          Change this if your API uses a different port. The address should end
          with /api.
        </p>
      </section>

      <form className="panel" onSubmit={saveSnapshot}>
        <div className="panel-heading">
          <h2>Import a snapshot</h2>
          <div className="account-toggle">
            <button
              type="button"
              className={accountType === 'TFSA' ? 'active' : ''}
              onClick={() => setAccountType('TFSA')}
            >
              TFSA
            </button>
            <button
              type="button"
              className={accountType === 'RRSP' ? 'active' : ''}
              onClick={() => setAccountType('RRSP')}
            >
              RRSP
            </button>
          </div>
        </div>

        <div className="grid">
          <div className="field">
            <label htmlFor="asOfDate">Snapshot date *</label>
            <input
              id="asOfDate"
              type="date"
              value={asOfDate}
              onChange={(event) => setAsOfDate(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="snapshotName">Snapshot name</label>
            <input
              id="snapshotName"
              value={snapshotName}
              onChange={(event) => setSnapshotName(event.target.value)}
              placeholder="e.g. November TFSA"
            />
          </div>
          <div className="field">
            <label htmlFor="source">Source</label>
            <input
              id="source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="e.g. TD Direct Investing"
            />
          </div>
        </div>

        <div style={{ marginTop: 22 }}>
          <div className="panel-heading">
            <h2>Positions</h2>
            <span className="muted">{positions.length} position(s)</span>
          </div>

          {positions.map((position, index) => (
            <div className="position-card" key={index}>
              <div className="position-title">
                <span>Position {index + 1}</span>
                <button
                  className="button danger"
                  type="button"
                  onClick={() => removePosition(index)}
                  disabled={positions.length === 1}
                >
                  Remove
                </button>
              </div>

              <div className="position-grid">
                <div className="field">
                  <label>Symbol *</label>
                  <input
                    value={position.symbol}
                    onChange={(event) =>
                      updatePosition(index, 'symbol', event.target.value)
                    }
                    placeholder="e.g. NVDA"
                    required
                  />
                </div>
                <div className="field wide">
                  <label>Instrument name *</label>
                  <input
                    value={position.name}
                    onChange={(event) =>
                      updatePosition(index, 'name', event.target.value)
                    }
                    placeholder="e.g. NVIDIA Corporation"
                    required
                  />
                </div>
                <div className="field">
                  <label>Type *</label>
                  <select
                    value={position.instrumentType}
                    onChange={(event) =>
                      updatePosition(
                        index,
                        'instrumentType',
                        event.target.value,
                      )
                    }
                  >
                    <option value="STOCK">Stock</option>
                    <option value="ETF">ETF</option>
                  </select>
                </div>
                <div className="field">
                  <label>Exchange *</label>
                  <input
                    value={position.exchange}
                    onChange={(event) =>
                      updatePosition(index, 'exchange', event.target.value)
                    }
                    placeholder="NASDAQ"
                    required
                  />
                </div>
                <div className="field">
                  <label>Currency *</label>
                  <select
                    value={position.currency}
                    onChange={(event) =>
                      updatePosition(index, 'currency', event.target.value)
                    }
                  >
                    <option value="USD">USD</option>
                    <option value="CAD">CAD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
                <div className="field">
                  <label>Quantity</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={position.quantity}
                    onChange={(event) =>
                      updatePosition(index, 'quantity', event.target.value)
                    }
                    placeholder="e.g. 10"
                  />
                </div>
                <div className="field">
                  <label>Market value</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={position.marketValue}
                    onChange={(event) =>
                      updatePosition(index, 'marketValue', event.target.value)
                    }
                    placeholder="e.g. 2500"
                  />
                </div>
                <div className="field">
                  <label>Portfolio weight (%)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={position.portfolioWeight}
                    onChange={(event) =>
                      updatePosition(
                        index,
                        'portfolioWeight',
                        event.target.value,
                      )
                    }
                    placeholder="e.g. 5.25"
                  />
                </div>
                <div className="field">
                  <label>Share class (optional)</label>
                  <input
                    value={position.shareClass}
                    onChange={(event) =>
                      updatePosition(index, 'shareClass', event.target.value)
                    }
                    placeholder="e.g. Class A"
                  />
                </div>
              </div>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={position.isCdr}
                  onChange={(event) =>
                    updatePosition(index, 'isCdr', event.target.checked)
                  }
                />
                This is a Canadian Depositary Receipt (CDR)
              </label>
            </div>
          ))}

          <button
            className="button secondary"
            type="button"
            onClick={addPosition}
          >
            + Add position
          </button>
        </div>

        <div className="field" style={{ marginTop: 20 }}>
          <label htmlFor="notes">Snapshot notes</label>
          <textarea
            id="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional notes about this portfolio snapshot…"
          />
        </div>

        {error && <div className="message error">{error}</div>}
        {success && <div className="message success">{success}</div>}

        <div className="actions">
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Saving snapshot…' : 'Save portfolio snapshot'}
          </button>
        </div>
      </form>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Saved snapshots</h2>
            <p className="subtitle">
              {snapshots.length} snapshot(s) currently stored.
            </p>
          </div>
          <button
            className="button secondary"
            type="button"
            onClick={() => void loadSnapshots()}
            disabled={loading}
          >
            {loading ? 'Loading…' : 'Reload'}
          </button>
        </div>

        {snapshots.length === 0 && !loading && (
          <p className="muted">No portfolio snapshots have been imported yet.</p>
        )}

        {snapshots.map((snapshot) => {
          const account =
            snapshot.positions[0]?.accountType ?? 'Unclassified'

          return (
            <article className="snapshot" key={snapshot.id}>
              <div className="snapshot-head">
                <div>
                  <div className="snapshot-name">
                    {snapshot.name || 'Portfolio snapshot'}
                  </div>
                  <div className="snapshot-meta">
                    {new Date(snapshot.asOfDate).toLocaleDateString()} ·{' '}
                    {snapshot.source || 'Source not specified'} ·{' '}
                    {snapshot.positions.length} position(s)
                  </div>
                </div>
                <span className="pill">{account}</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Quantity</th>
                      <th>Market value</th>
                      <th>Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.positions.map((position) => (
                      <tr key={position.id}>
                        <td><strong>{position.instrument.symbol}</strong></td>
                        <td>{position.instrument.name}</td>
                        <td>{position.instrument.instrumentType}</td>
                        <td>{formatNumber(position.quantity)}</td>
                        <td>
                          {position.currency || '—'}{' '}
                          {formatNumber(position.marketValue)}
                        </td>
                        <td>
                          {position.portfolioWeight == null
                            ? '—'
                            : `${formatNumber(position.portfolioWeight)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          )
        })}
      </section>
        </>
      )}
    </main>
  )
}

export default App
