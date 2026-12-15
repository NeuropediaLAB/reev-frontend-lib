<!--
Display population frequencies.

Note that we do not use VSkelLoader here as this is done in the child
components when necessary.
-->

<script setup lang="ts">
import { SeqvarInfoResult } from '../../api/annonars/types'
import { type Seqvar } from '../../lib/genomicVars'
import CollapsibleCard from '../CollapsibleCard/CollapsibleCard.vue'
import AutosomalFreqs from './AutosomalFreqs.vue'
import MitochondrialFreqs from './MitochondrialFreqs.vue'
import { isVariantMt } from './lib'

/** The component's props with defaults applied. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const props = defineProps<{
  /** Annotated sequence variant. */
  seqvar?: Seqvar
  /** Annotations. */
  varAnnos?: SeqvarInfoResult
}>()
</script>

<template>
  <CollapsibleCard title="Population Frequencies" docs-anchor="population-frequencies">
    <v-card-text>
      <MitochondrialFreqs
        v-if="isVariantMt(seqvar as Seqvar)"
        :seqvar="seqvar"
        :var-annos="varAnnos"
      />
      <div v-else>
        <v-row no-gutters>
          <v-col cols="6">
            <AutosomalFreqs :seqvar="seqvar" :var-annos="varAnnos" dataset="gnomadExomes" />
          </v-col>
          <v-col cols="6">
            <AutosomalFreqs :seqvar="seqvar" :var-annos="varAnnos" dataset="gnomadGenomes" />
          </v-col>
        </v-row>
      </div>
    </v-card-text>
  </CollapsibleCard>
</template>
