import { describe, expect, it } from 'vitest'

import { setupMountedComponents } from '../../lib/testUtils'
import CollapsibleCard from './CollapsibleCard.vue'

describe('CollapsibleCard.vue', async () => {
  it('renders the card body expanded by default', async () => {
    // arrange:
    const { wrapper } = await setupMountedComponents(
      { component: CollapsibleCard },
      {
        props: {
          title: 'Test Card'
        }
      }
    )

    // act: nothing, only test rendering

    // assert:
    expect(wrapper.text()).toContain('Test Card')
    expect(wrapper.find('.v-card-title .mdi-chevron-up').exists()).toBe(true)
  })

  it('collapses and expands the body on title click', async () => {
    // arrange:
    const { wrapper } = await setupMountedComponents(
      { component: CollapsibleCard },
      {
        props: {
          title: 'Test Card'
        }
      }
    )
    const body = wrapper.find('.collapsible-card-body')

    // act: click the title to collapse
    await wrapper.find('.v-card-title').trigger('click')

    // assert: body hidden, chevron flipped
    expect(body.attributes('style')).toContain('display: none')
    expect(wrapper.find('.v-card-title .mdi-chevron-down').exists()).toBe(true)

    // act: click the title again to expand
    await wrapper.find('.v-card-title').trigger('click')

    // assert: body visible again
    expect(body.attributes('style') ?? '').not.toContain('display: none')
    expect(wrapper.find('.v-card-title .mdi-chevron-up').exists()).toBe(true)
  })

  it('does not toggle when clicking a link inside the title', async () => {
    // arrange:
    const { wrapper } = await setupMountedComponents(
      { component: CollapsibleCard },
      {
        props: {
          title: 'Test Card',
          docsAnchor: 'test-anchor'
        }
      }
    )

    // act: click the DocsLink anchor inside the title
    await wrapper.find('.v-card-title a').trigger('click')

    // assert: card stays expanded
    expect(wrapper.find('.v-card-title .mdi-chevron-up').exists()).toBe(true)
  })
})
