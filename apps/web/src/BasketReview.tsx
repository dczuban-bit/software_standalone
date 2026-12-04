import { useEffect, useState } from 'react'
import {
  basketStatusLabel,
  nextBasketVersion,
  type BasketDetail,
  type BasketMembership,
  type BasketSummary,
  type BasketValidation,
} from './basket-review'
import {
  activateBasketVersion,
  approveBasketMembership,
  createBasketDraftVersion,
  getBasketVersion,
  listBasketVersions,
  removeDraftMembership,
} from './basket-review-api'

type Props = { apiBase: string }

function display(value: string | null | undefined) {
  return value?.trim() || 'Missing'
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

function Identity({ membership }: { membership: BasketMembership }) {
  const instrument = membership.instrument
  return (
    <dl className="identity-grid">
      <div><dt>Exchange</dt><dd>{display(instrument.exchange)}</dd></div>
      <div><dt>Currency</dt><dd>{display(instrument.currency)}</dd></div>
      <div><dt>Share class</dt><dd>{display(instrument.shareClass)}</dd></div>
      <div><dt>Instrument type</dt><dd>{instrument.instrumentType}</dd></div>
      <div><dt>CDR status</dt><dd>{instrument.isCdr ? 'CDR — explicitly recorded' : 'Not a CDR — explicitly recorded'}</dd></div>
      <div><dt>Instrument status</dt><dd>{instrument.isActive ? 'Active' : 'Inactive'}</dd></div>
    </dl>
  )
}

export default function BasketReview({ apiBase }: Props) {
  const [baskets, setBaskets] = useState<BasketSummary[]>([])
  const [selected, setSelected] = useState<BasketDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [approval, setApproval] = useState<BasketMembership | null>(null)
  const [removal, setRemoval] = useState<BasketMembership | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [activation, setActivation] = useState<BasketValidation | null>(null)

  async function loadBaskets() {
    setLoading(true)
    setError('')
    try {
      setBaskets(await listBasketVersions(apiBase))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load basket versions.')
    } finally {
      setLoading(false)
    }
  }

  async function loadDetail(id: string, clear = true) {
    setDetailLoading(true)
    if (clear) {
      setError('')
      setSuccess('')
      setActivation(null)
    }
    try {
      setSelected(await getBasketVersion(apiBase, id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load basket details.')
    } finally {
      setDetailLoading(false)
    }
  }

  async function refreshSelected() {
    if (!selected) return
    await Promise.all([loadBaskets(), loadDetail(selected.id, false)])
  }

  useEffect(() => {
    void loadBaskets()
    setSelected(null)
    // API changes are the only reason to reload this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase])

  async function approve() {
    if (!selected || !approval || !confirmed) return
    setSubmitting(true)
    setError('')
    try {
      await approveBasketMembership(apiBase, selected.id, approval.id, approval.instrument)
      const symbol = approval.instrument.symbol
      setApproval(null)
      setSuccess(symbol + ' was explicitly authorized after identity confirmation.')
      await refreshSelected()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not approve membership.')
    } finally {
      setSubmitting(false)
    }
  }

  async function activate() {
    if (!selected || selected.status !== 'DRAFT') return
    setSubmitting(true)
    setError('')
    setSuccess('')
    setActivation(null)
    try {
      const result = await activateBasketVersion(apiBase, selected.id)
      setActivation(result)
      if (result.valid) {
        setSuccess('Basket activated. The server archived previous active versions with the same name.')
        await refreshSelected()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not activate basket version.')
    } finally {
      setSubmitting(false)
    }
  }

  async function createDraft() {
    if (!selected || selected.status === 'DRAFT') return
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const result = await createBasketDraftVersion(apiBase, selected, nextBasketVersion(baskets, selected.name))
      setSuccess('Draft version ' + result.version + ' created. Every membership requires individual identity review.')
      await loadBaskets()
      await loadDetail(result.basketVersionId, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create draft version.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmRemoveMembership() {
    if (!selected || selected.status !== 'DRAFT' || !removal) return
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      await removeDraftMembership(apiBase, selected.id, removal.id)
      setSuccess(removal.instrument.symbol + ' was removed from draft version ' + selected.version + '.')
      setRemoval(null)
      await refreshSelected()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove membership from draft.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="basket-review">
      <style>{'.basket-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}.basket-card{display:block;text-align:left;border:1px solid #dfe5ee;border-radius:10px;background:#fff;color:#172033;padding:14px;cursor:pointer}.basket-card:hover,.basket-card.selected{border-color:#4268b2;box-shadow:0 0 0 3px rgba(66,104,178,.1)}.basket-card-heading,.basket-card-meta,.membership-header{display:flex;justify-content:space-between;gap:10px;align-items:start}.basket-card-meta{margin-top:9px;color:#68758a;font-size:12px}.status{display:inline-block;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap}.status-draft,.status-pending{background:#fff5df;color:#8a5a12}.status-active,.status-authorized{background:#e8f7ed;color:#21673d}.status-archived{background:#edf1f7;color:#536178}.validation-summary{display:flex;gap:12px;align-items:baseline;padding:13px 15px;border-radius:9px;margin-bottom:14px}.validation-summary.valid,.issue-block.valid{background:#edf8f0;border:1px solid #cbe8d2;color:#24633a}.validation-summary.invalid,.issue-block.blocking{background:#fff0f0;border:1px solid #f1caca;color:#963333}.issue-block.warning{background:#fff8e8;border:1px solid #f0dfb8;color:#76521c}.issue-block{padding:12px 14px;border-radius:9px;margin:12px 0;font-size:13px}.issue-block p,.issue-block ul{margin:7px 0 0}.membership-list{display:grid;gap:14px;margin-top:18px}.membership-card{border:1px solid #dfe5ee;border-radius:11px;padding:17px}.membership-card h3{margin:0 0 4px;font-size:16px}.identity-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0 10px}.identity-grid div{padding:10px;background:#f6f8fb;border-radius:7px;min-width:0}.identity-grid dt{font-size:11px;font-weight:800;color:#67758b}.identity-grid dd{margin:4px 0 0;font-size:13px;overflow-wrap:anywhere}.approval-backdrop{position:fixed;inset:0;z-index:10;padding:20px;display:grid;place-items:center;background:rgba(20,31,50,.45)}.approval-dialog{width:min(720px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;color:#172033;border-radius:14px;padding:24px;box-shadow:0 18px 55px rgba(0,0,0,.28)}.confirmation-check{display:flex;align-items:start;gap:9px;margin:17px 0 8px;font-size:13px;color:#33445f}.confirmation-check input{width:auto;margin-top:3px}@media(max-width:720px){.identity-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.membership-header,.validation-summary{align-items:start;flex-direction:column}}@media(max-width:480px){.identity-grid{grid-template-columns:1fr}}'}</style>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Basket versions</h2>
            <p className="subtitle">Review every draft, active, and archived basket version.</p>
          </div>
          <button className="button secondary" type="button" onClick={() => void loadBaskets()} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh baskets'}
          </button>
        </div>
        {error && <div className="message error" role="alert">{error}</div>}
        {success && <div className="message success" role="status">{success}</div>}
        {baskets.length === 0 && !loading && <p className="muted">No basket versions have been imported yet.</p>}
        <div className="basket-list" aria-label="Basket versions">
          {baskets.map((basket) => (
            <button
              className={'basket-card ' + (selected?.id === basket.id ? 'selected' : '')}
              type="button"
              key={basket.id}
              onClick={() => void loadDetail(basket.id)}
            >
              <span className="basket-card-heading">
                <span><strong>{basket.name}</strong><span className="muted"> · version {basket.version}</span></span>
                <span className={'status status-' + basket.status.toLowerCase()}>{basketStatusLabel(basket.status)}</span>
              </span>
              <span className="basket-card-meta">
                {basket.authorizedCount} authorized / {basket.membershipCount} memberships
                {basket.status === 'ARCHIVED' && ' · archived ' + date(basket.effectiveTo)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {detailLoading && <section className="panel"><p className="muted">Loading basket review…</p></section>}

      {selected && !detailLoading && (
        <section className="panel" aria-label="Basket detail">
          <div className="panel-heading">
            <div>
              <h2>{selected.name} <span className="muted">version {selected.version}</span></h2>
              <p className="subtitle">
                <span className={'status status-' + selected.status.toLowerCase()}>{basketStatusLabel(selected.status)}</span>
                {' · '}{selected.validation.instrumentCount} instruments · {selected.validation.stockCount} stocks · {selected.validation.etfCount} ETFs
              </p>
            </div>
            {selected.status !== 'DRAFT' && (
              <button className="button secondary" type="button" onClick={() => void createDraft()} disabled={submitting || selected.memberships.length === 0}>
                {submitting ? 'Creating draft…' : 'Create draft version'}
              </button>
            )}
            {selected.status === 'DRAFT' && (
              <button className="button" type="button" onClick={() => void activate()} disabled={submitting || !selected.validation.valid}>
                {submitting ? 'Activating…' : 'Activate validated basket'}
              </button>
            )}
          </div>

          <div className={'validation-summary ' + (selected.validation.valid ? 'valid' : 'invalid')}>
            <strong>{selected.validation.valid ? 'Ready for activation' : 'Activation is blocked'}</strong>
            <span>{selected.validation.valid
              ? 'Every membership currently passes server-side validation.'
              : selected.validation.errors.length + ' blocking issue(s) must be resolved or explicitly reviewed.'}</span>
          </div>

          {!selected.validation.valid && (
            <div className="issue-block blocking" aria-label="Blocking validation errors">
              <strong>Blocking errors</strong>
              <ul>{selected.validation.errors.map((item, index) => <li key={item + index}>{item}</li>)}</ul>
            </div>
          )}

          {activation && (
            <div className={'issue-block ' + (activation.valid ? 'valid' : 'blocking')} aria-label="Activation response">
              <strong>{activation.valid ? 'Server activation response' : 'Server activation response: blocked'}</strong>
              {activation.errors.length > 0
                ? <ul>{activation.errors.map((item, index) => <li key={item + index}>{item}</li>)}</ul>
                : <p>Validation passed and the server activated this version.</p>}
            </div>
          )}

          <div className="membership-list">
            {selected.memberships.map((membership) => (
              <article className="membership-card" key={membership.id}>
                <div className="membership-header">
                  <div>
                    <h3>{membership.instrument.symbol} <span className="muted">{membership.instrument.name}</span></h3>
                    <p className="subtitle">{membership.instrument.instrumentType} · Basket type: {membership.basketType}</p>
                  </div>
                  <span className={membership.isAuthorized ? 'status status-authorized' : 'status status-pending'}>
                    {membership.isAuthorized ? 'Authorized' : 'Review required'}
                  </span>
                </div>
                <Identity membership={membership} />
                {membership.validationErrors.length > 0 && (
                  <div className="issue-block blocking">
                    <strong>Blocking errors</strong>
                    <ul>{membership.validationErrors.map((item, index) => <li key={item + index}>{item}</li>)}</ul>
                  </div>
                )}
                {membership.identityWarnings.length > 0 && (
                  <div className="issue-block warning">
                    <strong>Review warnings</strong>
                    <ul>{membership.identityWarnings.map((item) => <li key={item.code}>{item.message}</li>)}</ul>
                  </div>
                )}
                {!membership.isAuthorized && selected.status === 'DRAFT' && (
                  <div className="actions">
                    <button className="button secondary" type="button" onClick={() => { setApproval(membership); setConfirmed(false) }}>
                      Review and approve identity
                    </button>
                      <button className="button secondary" type="button" disabled={submitting} onClick={() => setRemoval(membership)}>
                      Remove from draft
                    </button>
                  </div>
                )}
                {membership.isAuthorized && selected.status === 'DRAFT' && (
                  <div className="actions">
                    <button className="button secondary" type="button" disabled={submitting} onClick={() => setRemoval(membership)}>
                      Remove from draft
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {approval && selected && (
        <div className="approval-backdrop" role="presentation">
          <section className="approval-dialog" role="dialog" aria-modal="true" aria-labelledby="identity-approval-title">
            <h2 id="identity-approval-title">Confirm instrument identity</h2>
            <p className="subtitle">Approval is explicit. This authorizes only this membership in this draft version.</p>
            <Identity membership={approval} />
            <label className="confirmation-check">
              <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
              I confirm all identity fields above describe the security I authorize for this basket.
            </label>
            <p className="muted">Canadian exchange or currency data alone does not establish CDR status.</p>
            <div className="actions">
              <button className="button" type="button" disabled={!confirmed || submitting} onClick={() => void approve()}>
                {submitting ? 'Authorizing…' : 'Confirm and authorize membership'}
              </button>
              <button className="button secondary" type="button" disabled={submitting} onClick={() => setApproval(null)}>Cancel</button>
            </div>
          </section>
        </div>
      )}

      {removal && selected && (
        <div className="approval-backdrop" role="presentation">
          <section className="approval-dialog" role="alertdialog" aria-modal="true" aria-labelledby="remove-membership-title" aria-describedby="remove-membership-description">
            <h2 id="remove-membership-title">Remove membership from draft?</h2>
            <p id="remove-membership-description">
              Remove <strong>{removal.instrument.symbol}</strong> ({removal.instrument.name}) from {selected.name} version {selected.version}?
            </p>
            <p className="muted">This removes it only from this DRAFT version. Other versions and the instrument record are unchanged.</p>
            <div className="actions">
              <button className="button" type="button" disabled={submitting} onClick={() => void confirmRemoveMembership()}>
                {submitting ? 'Removing…' : 'Confirm removal'}
              </button>
              <button className="button secondary" type="button" disabled={submitting} onClick={() => setRemoval(null)}>Cancel</button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
