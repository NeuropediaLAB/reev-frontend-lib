<script setup lang="ts">
import { ref } from 'vue'

import { ExtractedVcvRecordList } from '../../pbs/annonars/clinvar/minimal'
import CollapsibleCard from '../CollapsibleCard/CollapsibleCard.vue'
import GermlineClassification from './GermlineClassification.vue'
import RcvRow from './RcvRow.vue'
import SomaticClinicalImpact from './SomaticClinicalImpact.vue'
import SomaticOncongenicity from './SomaticOncogenicity.vue'

/** This component's props */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const props = defineProps<{
  /** ClinVar record from annonars */
  clinvarRecords?: ExtractedVcvRecordList
}>()

/** Whether the card is expanded; component state. */
const expand = ref<boolean>(false)
</script>

<template>
  <CollapsibleCard v-if="clinvarRecords?.records?.length" title="ClinVar" docs-anchor="clinvar">
    <v-card-subtitle>
      <template
        v-for="clinvarRecord in clinvarRecords?.records ?? []"
        :key="clinvarRecord.accession!.accession"
      >
        <a
          :href="`https://www.ncbi.nlm.nih.gov/clinvar/?term=${clinvarRecord.accession!.accession}.${clinvarRecord.accession!.version}`"
          target="_blank"
        >
          <v-icon>mdi-launch</v-icon>
          <span class="text-no-wrap">
            {{ clinvarRecord.accession!.accession }}.{{ clinvarRecord.accession!.version }}
          </span>
        </a>
      </template>
    </v-card-subtitle>
    <template
      v-for="clinvarRecord in clinvarRecords?.records ?? []"
      :key="clinvarRecord.accession!.accession"
    >
      <v-row>
        <v-col cols="6" class="ml-4 mb-3">
          <GermlineClassification
            :germline-classification="clinvarRecord?.classifications?.germlineClassification"
          />
        </v-col>
      </v-row>
      <v-row no-gutters class="ml-4 mb-2">
        <v-col cols="6">
          <SomaticClinicalImpact
            :clinical-impact="clinvarRecord?.classifications?.somaticClinicalImpact"
          />
        </v-col>
        <v-col cols="6">
          <SomaticOncongenicity
            :oncogenicity-classification="
              clinvarRecord?.classifications?.oncogenicityClassification
            "
          />
        </v-col>
      </v-row>
    </template>
    <v-expand-transition>
      <div v-show="expand">
        <v-divider />

        <template
          v-for="clinvarRecord in clinvarRecords?.records ?? []"
          :key="clinvarRecord.accession!.accession"
        >
          <v-card-title> ClinVar Variant / Condition Records </v-card-title>
          <v-card-subtitle v-if="(clinvarRecords?.records?.length ?? 0) > 1">
            <a
              :href="`https://www.ncbi.nlm.nih.gov/clinvar/?term=${clinvarRecord.accession!.accession}.${clinvarRecord.accession!.version}`"
              target="_blank"
            >
              <v-icon>mdi-launch</v-icon>
              <span class="text-no-wrap">
                {{ clinvarRecord.accession!.accession }}.{{ clinvarRecord.accession!.version }}
              </span>
            </a>
          </v-card-subtitle>
          <v-card-text>
            <p>Below are all variant/condition records for all assessed conditions from ClinVar.</p>
            <v-table density="compact" class="mt-3">
              <thead>
                <tr>
                  <th>Condition</th>
                  <th>Classification (# of submissions)</th>
                  <th>Review Status</th>
                  <th>Variant / Condition Record</th>
                </tr>
              </thead>
              <tbody>
                <RcvRow
                  v-for="rcvRecord of clinvarRecord.rcvs"
                  :key="rcvRecord.accession!.accession"
                  :rcv="rcvRecord"
                />
              </tbody>
            </v-table>
          </v-card-text>
        </template>
      </div>
    </v-expand-transition>

    <v-divider />

    <v-card-actions>
      <v-btn @click="expand = !expand">
        {{ !expand ? 'Show Variant / Condition Records' : 'Hide Variant / Condition Records' }}
      </v-btn>
      <v-spacer />
      <v-btn :icon="expand ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="expand = !expand" />
    </v-card-actions>
  </CollapsibleCard>

  <CollapsibleCard v-else variant="elevated" title="ClinVar" docs-anchor="clinvar">
    <v-card-text> Variant not present in local ClinVar copy. </v-card-text>
  </CollapsibleCard>
</template>
