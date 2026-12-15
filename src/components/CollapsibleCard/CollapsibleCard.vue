<!--
A card wrapper that adds a collapse/expand chevron to the card title,
similar to the one in the GeneLiteratureCard.

The body is expanded by default; clicking the title (outside of links
and buttons) collapses or expands it.
-->
<script setup lang="ts">
import { ref } from 'vue'

import DocsLink from '../DocsLink/DocsLink.vue'

/** This component's props. */
const props = withDefaults(
  defineProps<{
    /** Card title text; ignored if the `title` slot is provided. */
    title?: string
    /** Documentation anchor; renders a `DocsLink` after the title. */
    docsAnchor?: string
    /** Render the card body collapsed initially. */
    startCollapsed?: boolean
  }>(),
  {
    title: undefined,
    docsAnchor: undefined,
    startCollapsed: false
  }
)

/** Whether the card body is currently expanded. */
const open = ref<boolean>(!props.startCollapsed)

/** Toggle the body, ignoring clicks on links and buttons inside the title. */
const onTitleClick = (event: MouseEvent) => {
  if ((event.target as HTMLElement | null)?.closest('a, button')) {
    return
  }
  open.value = !open.value
}
</script>

<template>
  <v-card>
    <v-card-title
      class="pb-0 pr-2 cursor-pointer"
      :title="open ? 'Hide' : 'Show'"
      @click="onTitleClick"
    >
      <slot name="title">
        {{ title }}
        <DocsLink v-if="docsAnchor" :anchor="docsAnchor" />
      </slot>
      <v-icon size="small" class="ml-2">
        {{ open ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
      </v-icon>
    </v-card-title>
    <div v-show="open" class="collapsible-card-body">
      <slot />
    </div>
  </v-card>
</template>

<style scoped>
.v-card-title {
  cursor: pointer;
}
</style>
