<!--
This component triggers a federated lookup of a variant across public GA4GH
Beacon v2 instances.

The original implementation embedded the `beacon-network.org` widget in an
`<iframe>`; that portal is currently unreachable, so this card now queries the
individual member beacons directly and shows their per-beacon status.
-->
<script setup lang="ts">
import { computed, ref } from 'vue'

import { type BeaconResult, countHits, queryBeacons } from '../../lib/beacon'
import { type Seqvar } from '../../lib/genomicVars'
import DocsLink from '../DocsLink/DocsLink.vue'

/** This component's props. */
const props = defineProps<{
  /** Sequence variant to look up in the Beacon Network. */
  seqvar?: Seqvar
}>()

/** True while a federation query is in flight. */
const loading = ref<boolean>(false)
/** Per-beacon results of the last query (null until the first query). */
const results = ref<BeaconResult[] | null>(null)
/** Set when the whole lookup unexpectedly failed (defensive; per-beacon errors are in `results`). */
const failed = ref<string | null>(null)

/** Human-readable headline for the last query. */
const summary = computed<string | null>(() => {
  if (!results.value) {
    return null
  }
  const hits = countHits(results.value)
  const checked = results.value.filter(
    (result) => result.status === 'HIT' || result.status === 'MISS'
  ).length
  return `${hits} de ${checked} beacons registraron el variante`
})

/** Presentation metadata for a beacon result status. */
const statusMeta = (
  status: BeaconResult['status']
): { color: string; icon: string; label: string } => {
  switch (status) {
    case 'HIT':
      return { color: 'success', icon: 'mdi-check-circle', label: 'Registrado' }
    case 'MISS':
      return { color: 'grey', icon: 'mdi-close-circle-outline', label: 'No registrado' }
    case 'NO_ASSEMBLY':
      return { color: 'warning', icon: 'mdi-help-circle-outline', label: 'Sin datos para este build' }
    default:
      return { color: 'error', icon: 'mdi-alert-circle-outline', label: 'Error' }
  }
}

/**
 * Query the configured public Beacon v2 instances for the current variant.
 */
const runQuery = async () => {
  if (!props.seqvar || loading.value) {
    return
  }
  loading.value = true
  failed.value = null
  results.value = null
  try {
    results.value = await queryBeacons(props.seqvar)
  } catch (err) {
    failed.value = (err as Error)?.message ?? String(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <v-card>
    <v-card-title class="pb-0 pr-2">
      Beacon Network
      <DocsLink anchor="variant-tools" />
    </v-card-title>
    <v-card-subtitle class="text-overline">
      Lookup Variant in GA4GH Beacon Network
    </v-card-subtitle>

    <!-- no variant loaded -->
    <v-card-text v-if="!seqvar">No variant available for a Beacon lookup.</v-card-text>

    <!-- idle: show the trigger button -->
    <v-card-text v-else-if="!loading && !results && !failed">
      <v-btn
        prepend-icon="mdi-cloud-search"
        variant="tonal"
        rounded="sm"
        @click="runQuery()"
      >
        Query Beacon Network
      </v-btn>
    </v-card-text>

    <!-- loading -->
    <v-card-text v-else-if="loading">
      <v-progress-circular indeterminate size="24" class="mr-2" />
      Querying Beacon Network …
    </v-card-text>

    <!-- whole-query failure (defensive) -->
    <v-card-text v-else-if="failed">
      <v-alert type="error" density="compact" class="mb-2">{{ failed }}</v-alert>
      <v-btn prepend-icon="mdi-refresh" variant="tonal" size="small" @click="runQuery()">
        Retry
      </v-btn>
    </v-card-text>

    <!-- per-beacon results -->
    <v-card-text v-else-if="results && results.length">
      <div class="mb-2 d-flex align-center">
        <span>{{ summary }}</span>
        <v-spacer />
        <v-btn
          prepend-icon="mdi-refresh"
          variant="tonal"
          size="small"
          :loading="loading"
          @click="runQuery()"
        >
          Re-query
        </v-btn>
      </div>
      <v-list density="compact" lines="two">
        <v-list-item
          v-for="result in results"
          :key="result.id"
          :title="result.label"
          :subtitle="result.note"
        >
          <template #prepend>
            <v-icon :icon="statusMeta(result.status).icon" :color="statusMeta(result.status).color" />
          </template>
          <template #append>
            <v-chip size="small" :color="statusMeta(result.status).color">
              {{ statusMeta(result.status).label }}
            </v-chip>
          </template>
        </v-list-item>
      </v-list>
    </v-card-text>
  </v-card>
</template>
