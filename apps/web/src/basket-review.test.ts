import { describe, expect, it } from '../../api/node_modules/vitest'
import {
  basketStatusLabel,
  confirmationFor,
  groupValidationErrors,
  nextBasketVersion,
  type BasketDetail,
  type BasketInstrument,
} from './basket-review'

const instrument: BasketInstrument = {
  id: 'instrument-1',
  symbol: 'CBRS',
  name: 'Cerebras Systems CDR',
  exchange: 'TSX',
  currency: 'CAD',
  shareClass: 'CDR',
  instrumentType: 'STOCK',
  isCdr: true,
  isActive: true,
}

const detail: BasketDetail = {
  id: 'basket-1',
  name: 'Technology stocks',
  version: 2,
  status: 'DRAFT',
  effectiveFrom: null,
  effectiveTo: null,
  notes: null,
  createdAt: '2026-11-30T00:00:00.000Z',
  validation: {
    valid: false,
    instrumentCount: 1,
    stockCount: 1,
    etfCount: 0,
    errors: ['CBRS: instrument identity has not been reviewed and authorized.'],
  },
  memberships: [{
    id: 'membership-1', basketVersionId: 'basket-1', instrumentId: 'instrument-1', basketType: 'STOCK',
    assignedSector: null, assignedSubsector: null, allocationGroup: null, minimumWeight: null, maximumWeight: null,
    isAuthorized: false, instrument,
    validationErrors: ['CBRS: instrument identity has not been reviewed and authorized.'],
    identityWarnings: [{ severity: 'REVIEW', code: 'TSX_USD_REVIEW', message: 'Verify trading currency manually.' }],
  }],
}

describe('basket review frontend model', () => {
  it('labels active, draft, and archived basket versions for display', () => {
    expect(basketStatusLabel('ACTIVE')).toBe('Active')
    expect(basketStatusLabel('DRAFT')).toBe('Draft')
    expect(basketStatusLabel('ARCHIVED')).toBe('Archived')
  })

  it('chooses the next version after all listed historical versions', () => {
    const versions = [
      { id: 'a', name: 'Technology stocks', version: 1 },
      { id: 'b', name: 'Technology stocks', version: 3 },
      { id: 'c', name: 'Other', version: 12 },
    ] as BasketDetail[]
    expect(nextBasketVersion(versions, 'Technology stocks')).toBe(4)
    expect(nextBasketVersion([], 'New basket')).toBe(1)
  })

  it('preserves every stored identity field for explicit approval', () => {
    expect(confirmationFor(instrument)).toEqual({
      symbol: 'CBRS', exchange: 'TSX', currency: 'CAD', shareClass: 'CDR', instrumentType: 'STOCK', isCdr: true,
    })
  })

  it('keeps blocking errors distinct from identity warnings supplied by the API', () => {
    expect(groupValidationErrors(detail)).toEqual(detail.validation.errors)
    expect(detail.memberships[0].identityWarnings[0].severity).toBe('REVIEW')
    expect(detail.memberships[0].validationErrors).toHaveLength(1)
  })

  it('represents a failed activation response as itemized validation errors', () => {
    expect(groupValidationErrors(detail)).toContain('CBRS: instrument identity has not been reviewed and authorized.')
  })

  it('supports an authorized, active replacement status after a refreshed response', () => {
    const refreshed: BasketDetail = { ...detail, status: 'ACTIVE', validation: { ...detail.validation, valid: true, errors: [] } }
    expect(refreshed.status).toBe('ACTIVE')
    expect(refreshed.validation.valid).toBe(true)
  })
})
