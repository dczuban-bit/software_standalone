import { describe, expect, it, vi } from '../../api/node_modules/vitest'
import {
  activateBasketVersion,
  approveBasketMembership,
  createBasketDraftVersion,
  getBasketVersion,
  listBasketVersions,
  removeDraftMembership,
} from './basket-review-api'
import type { BasketInstrument } from './basket-review'

const instrument: BasketInstrument = {
  id: 'instrument-1', symbol: 'CBRS', name: 'Cerebras CDR', exchange: 'TSX', currency: 'CAD',
  shareClass: 'CDR', instrumentType: 'STOCK', isCdr: true, isActive: true,
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('basket review API client', () => {
  it('loads basket versions including active, draft, and archived statuses', async () => {
    const fetcher = vi.fn().mockResolvedValue(response([
      { id: 'a', status: 'ACTIVE' }, { id: 'd', status: 'DRAFT' }, { id: 'x', status: 'ARCHIVED' },
    ]))
    const results = await listBasketVersions('http://localhost:3000/api/', fetcher)
    expect(fetcher).toHaveBeenCalledWith('http://localhost:3000/api/baskets')
    expect(results.map((item) => item.status)).toEqual(['ACTIVE', 'DRAFT', 'ARCHIVED'])
  })

  it('loads membership identity, blocking errors, and review warnings from basket detail', async () => {
    const detail = {
      id: 'basket-1', name: 'Technology', version: 1, status: 'DRAFT', effectiveFrom: null, effectiveTo: null, notes: null, createdAt: '',
      validation: { valid: false, instrumentCount: 1, stockCount: 1, etfCount: 0, errors: ['CBRS: not authorized'] },
      memberships: [{ id: 'membership-1', instrument, validationErrors: ['CBRS: not authorized'], identityWarnings: [{ code: 'TSX_USD_REVIEW', severity: 'REVIEW' }] }],
    }
    const loaded = await getBasketVersion('http://localhost:3000/api', 'basket-1', vi.fn().mockResolvedValue(response(detail)))
    expect(loaded.memberships[0].instrument.shareClass).toBe('CDR')
    expect(loaded.memberships[0].validationErrors).toHaveLength(1)
    expect(loaded.memberships[0].identityWarnings[0].severity).toBe('REVIEW')
  })

  it('sends an explicit, complete identity confirmation for an individual membership', async () => {
    const fetcher = vi.fn().mockResolvedValue(response({ membershipId: 'membership-1', isAuthorized: true }))
    await approveBasketMembership('http://localhost:3000/api', 'basket-1', 'membership-1', instrument, fetcher)
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:3000/api/baskets/basket-1/memberships/membership-1/approve',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          symbol: 'CBRS', exchange: 'TSX', currency: 'CAD', shareClass: 'CDR', instrumentType: 'STOCK', isCdr: true,
        }),
      }),
    )
  })

  it('copies recorded membership details into a new draft import without authorization', async () => {
    const source = {
      id: 'basket-1', name: 'Technology', version: 1, status: 'ACTIVE' as const,
      effectiveFrom: null, effectiveTo: null, notes: null, createdAt: '',
      validation: { valid: false, instrumentCount: 1, stockCount: 1, etfCount: 0, errors: [] },
      memberships: [{
        id: 'membership-1', basketVersionId: 'basket-1', instrumentId: 'instrument-1', basketType: 'STOCK' as const,
        assignedSector: null, assignedSubsector: 'Software', allocationGroup: null, minimumWeight: 0.01, maximumWeight: 0.05,
        isAuthorized: true, instrument,
        validationErrors: [], identityWarnings: [],
      }],
    }
    const fetcher = vi.fn().mockResolvedValue(response({ basketVersionId: 'basket-2', basketName: 'Technology', version: 2, memberships: 1 }))
    await createBasketDraftVersion('http://localhost:3000/api', source, 2, fetcher)
    const [, request] = fetcher.mock.calls[0]
    const payload = JSON.parse(request.body)
    expect(payload).toMatchObject({ basketName: 'Technology', version: 2 })
    expect(payload.rows[0]).toMatchObject({
      symbol: 'CBRS', exchange: 'TSX', currency: 'CAD', shareClass: 'CDR', isCdr: true,
      basketType: 'STOCK', assignedSubsector: 'Software', minimumWeight: 0.01, maximumWeight: 0.05,
    })
    expect(payload.rows[0]).not.toHaveProperty('isAuthorized')
    expect(payload).not.toHaveProperty('memberships')
  })

  it('returns failed activation with itemized server errors', async () => {
    const result = await activateBasketVersion(
      'http://localhost:3000/api',
      'basket-1',
      vi.fn().mockResolvedValue(response({ valid: false, errors: ['CBRS: identity has not been reviewed.'] }, 409)),
    )
    expect(result.valid).toBe(false)
    expect(result.errors).toContain('CBRS: identity has not been reviewed.')
  })

  it('removes a membership through the draft-only API route', async () => {
    const fetcher = vi.fn().mockResolvedValue(response({ basketVersionId: 'basket-1', membershipId: 'membership-1', removed: true }))
    await removeDraftMembership('http://localhost:3000/api', 'basket-1', 'membership-1', fetcher)
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:3000/api/baskets/basket-1/memberships/membership-1',
      { method: 'DELETE' },
    )
  })

  it('returns successful activation so the UI can refresh active status', async () => {
    const result = await activateBasketVersion(
      'http://localhost:3000/api',
      'basket-1',
      vi.fn().mockResolvedValue(response({ valid: true, errors: [], instrumentCount: 1, stockCount: 1, etfCount: 0 })),
    )
    expect(result.valid).toBe(true)
  })
})
