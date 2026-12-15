<!--
This component allows to trigger a query to the Beacon Network for a given variant.

The query is performed using the `<iframe>` feature of `beacon-network.org`.
-->
<script setup lang="ts">
import { ref } from 'vue'

import { type Seqvar } from '../../lib/genomicVars'
import CollapsibleCard from '../CollapsibleCard/CollapsibleCard.vue'

/** This component's props. */
const props = defineProps<{
  /** Sequence variant to show the card for */
  seqvar?: Seqvar
}>()

/** The beacon iframe address; when set the iframe is loaded. */
const beaconAddress = ref<string>('')

/** Update `beaconAddress.value` to the URL indicated by `props.seqvar`. */
const loadBeacon = () => {
  if (!props.seqvar) {
    return
  }
  beaconAddress.value =
    'https://beacon-network.org:443/#/widget?rs=' +
    props.seqvar.genomeBuild +
    '&chrom=' +
    props.seqvar.chrom +
    '&pos=' +
    props.seqvar.pos +
    '&ref=' +
    props.seqvar.del +
    '&allele=' +
    props.seqvar.ins
}
</script>

<template>
  <CollapsibleCard title="Beacon Network" docs-anchor="variant-tools">
    <v-card-subtitle class="text-overline">
      Lookup Variant in GA4GH Beacon Network
    </v-card-subtitle>
    <v-card-text v-if="beaconAddress">
      <iframe
        ref="beaconFrame"
        :src="beaconAddress"
        style="width: 100%; height: 300px; overflow: auto; border: 0"
        vspace="0"
        hspace="0"
      />
    </v-card-text>
    <v-card-text v-else>
      <v-btn prepend-icon="mdi-cloud-search" variant="tonal" rounded="sm" @click="loadBeacon()">
        Query Beacon Network
      </v-btn>
    </v-card-text>
  </CollapsibleCard>
</template>
