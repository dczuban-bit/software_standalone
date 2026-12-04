export type BasketStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED'

export type BasketSummary = {
  id: string
  name: string
  version: number
  status: BasketStatus
  effectiveFrom: string | null
  effectiveTo: string | null
  notes: string | null
  createdAt: string
  membershipCount: number
  authorizedCount: number
  unauthorizedCount: number
}

export type IdentityWarning = {
  severity: 'REVIEW'
  code: string
  message: string
}

export type BasketInstrument = {
  id: string
  symbol: string
  name: string
  isActive: boolean
  instrumentType: 'STOCK' | 'ETF'
  currency: string | null
  exchange: string | null
  isCdr: boolean
  shareClass: string | null
}

export type BasketMembership = {
  id: string
  basketVersionId: string
  instrumentId: string
  basketType: 'STOCK' | 'ETF'
  assignedSector: string | null
  assignedSubsector: string | null
  allocationGroup: string | null
  minimumWeight: number | null
  maximumWeight: number | null
  isAuthorized: boolean
  instrument: BasketInstrument
  validationErrors: string[]
  identityWarnings: IdentityWarning[]
}

export type BasketValidation = {
  valid: boolean
  instrumentCount: number
  stockCount: number
  etfCount: number
  errors: string[]
}

export type BasketDetail = Omit<BasketSummary, 'membershipCount' | 'authorizedCount' | 'unauthorizedCount'> & {
  validation: BasketValidation
  memberships: BasketMembership[]
}

export function nextBasketVersion(baskets: BasketSummary[], name: string): number {
  return baskets
    .filter((basket) => basket.name === name)
    .reduce((latest, basket) => Math.max(latest, basket.version), 0) + 1
}

export type IdentityConfirmation = Pick<
  BasketInstrument,
  'symbol' | 'exchange' | 'currency' | 'shareClass' | 'instrumentType' | 'isCdr'
>

export function confirmationFor(instrument: BasketInstrument): IdentityConfirmation {
  return {
    symbol: instrument.symbol,
    exchange: instrument.exchange,
    currency: instrument.currency,
    shareClass: instrument.shareClass,
    instrumentType: instrument.instrumentType,
    isCdr: instrument.isCdr,
  }
}

export function basketStatusLabel(status: BasketStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

export function groupValidationErrors(detail: BasketDetail): string[] {
  return detail.validation.errors
}
