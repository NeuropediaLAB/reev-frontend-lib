import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import createFetchMock from 'vitest-fetch-mock'

import type { Seqvar } from '../../lib/genomicVars'
import { setupMountedComponents } from '../../lib/testUtils'
import SeqvarBeaconNetworkCard from './SeqvarBeaconNetworkCard.vue'

/** Sequence variant on GRCh37 (the build queried beacons do not hold). */
const seqvarGrch37: Seqvar = {
  genomeBuild: 'grch37',
  chrom: '17',
  pos: 41215920,
  del: 'G',
  ins: 'T',
  userRepr: 'grch37-17-41215920-G-T'
}

/** Sequence variant on GRCh38 (the build the tested beacon can answer for). */
const seqvarGrch38: Seqvar = {
  genomeBuild: 'grch38',
  chrom: '17',
  pos: 43071095,
  del: 'G',
  ins: 'T',
  userRepr: 'grch38-17-43071095-G-T'
}

/** Initialize mock for `fetch()`. */
const fetchMocker = createFetchMock(vi)

/** Click the "Query Beacon Network" button and let the query settle. */
const clickQuery = async (wrapper: any) => {
  const button = wrapper.find('button')
  expect(button.exists()).toBe(true) // guard
  await button.trigger('click')
  await flushPromises()
}

describe('SeqvarBeaconNetworkCard.vue', async () => {
  beforeEach(() => {
    fetchMocker.enableMocks()
    fetchMocker.resetMocks()
  })

  it('shows the Query button without querying on mount', async () => {
    // arrange:
    const { wrapper } = await setupMountedComponents(
      { component: SeqvarBeaconNetworkCard },
      { props: { seqvar: structuredClone(seqvarGrch37) } }
    )

    // assert:
    expect(wrapper.text()).toContain('Query Beacon Network')
    expect(fetchMocker).not.toHaveBeenCalled()
    expect(wrapper.html()).not.toContain('<iframe')
  })

  it('reports that a beacon does not hold the variant assembly without querying it', async () => {
    // arrange: GRCh37 variant, tested beacon holds GRCh38 only
    const { wrapper } = await setupMountedComponents(
      { component: SeqvarBeaconNetworkCard },
      { props: { seqvar: structuredClone(seqvarGrch37) } }
    )

    // act:
    await clickQuery(wrapper)

    // assert: no network request was made and the limitation is surfaced
    expect(fetchMocker).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('GRCh38')
    expect(wrapper.text()).toContain('Sin datos')
  })

  it('shows HIT when a beacon registers the variant', async () => {
    // arrange:
    fetchMocker.mockResponseOnce(JSON.stringify({ responseSummary: { exists: true } }))
    const { wrapper } = await setupMountedComponents(
      { component: SeqvarBeaconNetworkCard },
      { props: { seqvar: structuredClone(seqvarGrch38) } }
    )

    // act:
    await clickQuery(wrapper)

    // assert:
    expect(wrapper.text()).toContain('Registrado')
    expect(wrapper.text()).toContain('1 de 1')
  })

  it('shows MISS when a beacon reports the variant as absent', async () => {
    // arrange:
    fetchMocker.mockResponseOnce(JSON.stringify({ responseSummary: { exists: false } }))
    const { wrapper } = await setupMountedComponents(
      { component: SeqvarBeaconNetworkCard },
      { props: { seqvar: structuredClone(seqvarGrch38) } }
    )

    // act:
    await clickQuery(wrapper)

    // assert:
    expect(wrapper.text()).toContain('No registrado')
    expect(wrapper.text()).toContain('0 de 1')
  })

  it('shows an error when a beacon is unreachable', async () => {
    // arrange:
    fetchMocker.mockRejectOnce(new Error('Network Error'))
    const { wrapper } = await setupMountedComponents(
      { component: SeqvarBeaconNetworkCard },
      { props: { seqvar: structuredClone(seqvarGrch38) } }
    )

    // act:
    await clickQuery(wrapper)

    // assert:
    expect(wrapper.text()).toContain('Network Error')
    expect(wrapper.text()).toContain('Error')
  })
})
