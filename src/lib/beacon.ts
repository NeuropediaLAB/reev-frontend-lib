/**
 * Federated variant lookup against public GA4GH Beacon v2 instances.
 *
 * The historical Beacon Network web widget (`beacon-network.org`) that this card
 * used to embed is currently unreachable, so this module queries individual
 * member beacons directly through their Beacon v2 (boolean, "does this variant
 * exist") API. Every beacon is queried independently: a timeout or server error
 * in one beacon is isolated and reported per-beacon instead of failing the card.
 */

import { type Seqvar } from './genomicVars'

/** Genome build label as used in `Seqvar` -> Beacon `assemblyId`. */
const ASSEMBLY_BY_BUILD: Record<string, string> = {
  grch37: 'GRCh37',
  grch38: 'GRCh38'
}

/** Milliseconds to wait for a single beacon before giving up. */
const TIMEOUT_MS = 15000

/** Outcome of a per-beacon query. */
export type BeaconResultStatus = 'HIT' | 'MISS' | 'NO_ASSEMBLY' | 'ERROR'

/** Normalized result of querying one beacon for a variant. */
export interface BeaconResult {
  /** Beacon identifier (stable key). */
  id: string
  /** Human-readable name of the beacon / dataset. */
  label: string
  /** Whether the variant was observed (`HIT`), absent (`MISS`) or could not be answered. */
  status: BeaconResultStatus
  /** Optional explanatory note (e.g. server error, unsupported assembly). */
  note?: string
}

/** A public Beacon v2 endpoint that can be queried for a variant. */
export interface Beacon {
  /** Stable identifier. */
  id: string
  /** Human-readable name shown in the UI. */
  label: string
  /** Base URL of the beacon instance. */
  url: string
  /** Relative path of the boolean variant query endpoint. */
  endpoint: string
  /** Assembly IDs (GRCh37/GRCh38) the beacon can answer for. */
  assemblies: string[]
}

/**
 * Public Beacon v2 instances queried for the variant.
 *
 * A deliberately small, curated set of reachable public instances with CORS
 * enabled. Add entries to extend coverage; each is independent and fails
 * gracefully when down. `urlConfig` is *not* used: these are external third
 * party services, so they are queried directly.
 */
export const BEACON_REGISTRY: Beacon[] = [
  {
    id: 'afrigen-d',
    label: 'AfriGen-D · H3A V6 African Reference Panel',
    url: 'https://beacon.afrigen-d.org',
    endpoint: '/api/g_variants',
    assemblies: ['GRCh38']
  }
]

/**
 * Build the Beacon v2 boolean request body for a sequence variant.
 *
 * Only the fields the targeted endpoints support are sent; the afrigen-d beacon
 * rejects requests carrying a `meta` object, so it is omitted here.
 */
const buildQueryBody = (seqvar: Seqvar): Record<string, string | number> => {
  const assemblyId = ASSEMBLY_BY_BUILD[seqvar.genomeBuild] ?? seqvar.genomeBuild
  return {
    referenceName: seqvar.chrom,
    start: seqvar.pos,
    end: seqvar.pos,
    referenceBases: seqvar.del,
    alternateBases: seqvar.ins,
    assemblyId,
    requestedGranularity: 'boolean'
  }
}

/**
 * Query a single beacon for `seqvar`.
 *
 * Never throws: transport errors, timeouts and malformed responses are returned
 * as an `ERROR` (or `NO_ASSEMBLY`) result so the caller can render per-beacon
 * status.
 */
export const queryBeacon = async (beacon: Beacon, seqvar: Seqvar): Promise<BeaconResult> => {
  const base = { id: beacon.id, label: beacon.label }
  const assemblyId = ASSEMBLY_BY_BUILD[seqvar.genomeBuild]

  if (!assemblyId) {
    return { ...base, status: 'ERROR', note: `Build no soportado: ${seqvar.genomeBuild}` }
  }
  if (!beacon.assemblies.includes(assemblyId)) {
    return {
      ...base,
      status: 'NO_ASSEMBLY',
      note: `El beacon solo tiene datos para ${beacon.assemblies.join(' / ')} (variante en ${assemblyId})`
    }
  }

  let response: Response
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      response = await fetch(beacon.url + beacon.endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(buildQueryBody(seqvar)),
        signal: controller.signal
      })
    } finally {
      clearTimeout(timeout)
    }
  } catch (err: any) {
    const timedOut = err?.name === 'AbortError'
    return { ...base, status: 'ERROR', note: timedOut ? 'Tiempo de espera agotado' : err?.message ?? String(err) }
  }

  let data: any
  try {
    data = await response.json()
  } catch {
    return { ...base, status: 'ERROR', note: 'El beacon devolvió una respuesta no válida' }
  }

  const beaconError = data?.error
  if (beaconError?.errorMessage) {
    if (/no data for assembly/i.test(String(beaconError.errorMessage))) {
      return { ...base, status: 'NO_ASSEMBLY', note: String(beaconError.errorMessage) }
    }
    return { ...base, status: 'ERROR', note: String(beaconError.errorMessage) }
  }

  const exists = data?.responseSummary?.exists
  if (typeof exists === 'boolean') {
    return { ...base, status: exists ? 'HIT' : 'MISS' }
  }
  return { ...base, status: 'ERROR', note: 'Falta responseSummary.exists en la respuesta' }
}

/**
 * Query all configured beacons for `seqvar` in parallel. A failing beacon does
 * not affect the others.
 */
export const queryBeacons = async (seqvar: Seqvar): Promise<BeaconResult[]> => {
  const settled = await Promise.allSettled(
    BEACON_REGISTRY.map(async (beacon) => queryBeacon(beacon, seqvar))
  )
  return settled.map((result, index) =>
    result.status === 'fulfilled'
      ? result.value
      : {
          id: BEACON_REGISTRY[index].id,
          label: BEACON_REGISTRY[index].label,
          status: 'ERROR' as const,
          note: (result as PromiseRejectedResult).reason?.message ?? 'Consulta fallida'
        }
  )
}

/** Number of beacons that reported the variant as present. */
export const countHits = (results: BeaconResult[]): number =>
  results.filter((result) => result.status === 'HIT').length
