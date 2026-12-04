import {
  confirmationFor,
  type BasketDetail,
  type BasketInstrument,
  type BasketSummary,
  type BasketValidation,
} from './basket-review'

export type BasketImportResult = {
  basketVersionId: string
  basketName: string
  version: number
  importedInstruments: number
  existingInstruments: number
  memberships: number
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

function url(apiBase: string, path: string) {
  return apiBase.replace(/\/$/, '') + path
}

async function body(response: Response) {
  return response.json().catch(() => ({}))
}

async function ok(response: Response) {
  const result = await body(response)
  if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').')
  return result
}

export async function listBasketVersions(apiBase: string, fetcher: FetchLike = fetch): Promise<BasketSummary[]> {
  return ok(await fetcher(url(apiBase, '/baskets')))
}

export async function getBasketVersion(apiBase: string, id: string, fetcher: FetchLike = fetch): Promise<BasketDetail> {
  return ok(await fetcher(url(apiBase, '/baskets/' + id)))
}

export async function createBasketDraftVersion(
  apiBase: string,
  source: BasketDetail,
  version: number,
  fetcher: FetchLike = fetch,
): Promise<BasketImportResult> {
  const rows = source.memberships.map(({ instrument, ...membership }) => ({
    symbol: instrument.symbol,
    name: instrument.name,
    instrumentType: instrument.instrumentType,
    basketType: membership.basketType,
    exchange: instrument.exchange ?? undefined,
    currency: instrument.currency ?? undefined,
    shareClass: instrument.shareClass ?? undefined,
    isCdr: instrument.isCdr,
    assignedSector: membership.assignedSector ?? undefined,
    assignedSubsector: membership.assignedSubsector ?? undefined,
    allocationGroup: membership.allocationGroup ?? undefined,
    minimumWeight: membership.minimumWeight ?? undefined,
    maximumWeight: membership.maximumWeight ?? undefined,
  }))

  return ok(await fetcher(url(apiBase, '/baskets/import'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      basketName: source.name,
      version,
      notes: 'Draft copied from ' + source.name + ' version ' + source.version + '. Memberships require individual identity review.',
      rows,
    }),
  }))
}

export async function removeDraftMembership(
  apiBase: string,
  basketId: string,
  membershipId: string,
  fetcher: FetchLike = fetch,
) {
  return ok(await fetcher(
    url(apiBase, '/baskets/' + basketId + '/memberships/' + membershipId),
    { method: 'DELETE' },
  ))
}

export async function approveBasketMembership(
  apiBase: string,
  basketId: string,
  membershipId: string,
  instrument: BasketInstrument,
  fetcher: FetchLike = fetch,
) {
  return ok(await fetcher(
    url(apiBase, '/baskets/' + basketId + '/memberships/' + membershipId + '/approve'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(confirmationFor(instrument)),
    },
  ))
}

export async function activateBasketVersion(
  apiBase: string,
  basketId: string,
  fetcher: FetchLike = fetch,
): Promise<BasketValidation> {
  const response = await fetcher(url(apiBase, '/baskets/' + basketId + '/activate'), { method: 'POST' })
  const result = await body(response)

  // A 409 with valid=false is the API's expected, itemized activation result.
  if (response.status === 409 && result && typeof result.valid === 'boolean' && Array.isArray(result.errors)) {
    return result as BasketValidation
  }
  if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').')
  return result as BasketValidation
}
