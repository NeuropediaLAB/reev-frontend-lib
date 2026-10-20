<script setup lang="ts">
import { computed } from 'vue'

import { SeqvarInfoResult } from '../../api/annonars/types'
import { type Seqvar } from '../../lib/genomicVars'
import { urlConfig } from '../../lib/urlConfig'
import DocsLink from '../DocsLink/DocsLink.vue'

/** This component's props. */
const props = defineProps<{
  /** Annotated sequence variant. */
  seqvar?: Seqvar
  /** Annotations. */
  varAnnos?: SeqvarInfoResult
}>()

/** This component's emits. */
const emit = defineEmits<{
  /** An error occured, e.g., communicating with server. */
  error: [msg: string]
}>()

const ucscLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const db = props.seqvar.genomeBuild === 'grch37' ? 'hg19' : 'hg38'
  return (
    `https://genome-euro.ucsc.edu/cgi-bin/hgTracks?db=${db}&position=` +
    `${props.seqvar.chrom}:${props.seqvar.pos}-` +
    `${props.seqvar.pos + props.seqvar.del.length}`
  )
})

const ensemblLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const loc = `${props.seqvar.chrom}:${props.seqvar.pos}-${
    props.seqvar.pos + props.seqvar.del.length
  }`
  if (props.seqvar.genomeBuild === 'grch37') {
    return `https://grch37.ensembl.org/Homo_sapiens/Location/View?r=${loc}`
  } else if (props.seqvar.genomeBuild === 'grch38') {
    return `https://ensembl.org/Homo_sapiens/Location/View?r=${loc}`
  }
  return '#'
})

const dgvLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const db = props.seqvar.genomeBuild === 'grch37' ? 'hg19' : 'hg38'
  return (
    `http://dgv.tcag.ca/gb2/gbrowse/dgv2_${db}/?name=${props.seqvar.chrom}:` +
    `${props.seqvar.pos}-${props.seqvar.pos + props.seqvar.del.length};search=Search`
  )
})

const gnomadLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const dataset = props.seqvar.genomeBuild === 'grch37' ? 'gnomad_r2_1' : 'gnomad_r3'
  return (
    `https://gnomad.broadinstitute.org/region/${props.seqvar.chrom}:` +
    `${props.seqvar.pos}-${props.seqvar.pos + props.seqvar.del.length}?dataset=${dataset}`
  )
})

const mt85Linkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  if (props.seqvar.genomeBuild === 'grch37') {
    return (
      `https://www.genecascade.org/MT85/ChrPos85.cgi?chromosome=${props.seqvar.chrom}` +
      `&position=${props.seqvar.pos}&ref=${props.seqvar.del}&alt=${props.seqvar.ins}`
    )
  } else {
    return ''
  }
})

const mt2021Linkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  if (props.seqvar.genomeBuild === 'grch37') {
    return (
      `https://www.genecascade.org/MTc2021/ChrPos102.cgi?chromosome=${props.seqvar.chrom}` +
      `&position=${props.seqvar.pos}&ref=${props.seqvar.del}&alt=${props.seqvar.ins}`
    )
  } else {
    return ''
  }
})

const varsomeLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const urlRelease = props.seqvar.genomeBuild === 'grch37' ? 'hg19' : 'hg38'
  const chrom = props.seqvar.chrom.startsWith('chr')
    ? props.seqvar.chrom
    : `chr${props.seqvar.chrom}`
  return (
    `https://varsome.com/variant/${urlRelease}/${chrom}:${props.seqvar.pos}:` +
    `${props.seqvar.del}:${props.seqvar.ins}`
  )
})

const franklinLinkout = computed<string>(() => {
  if (!props.seqvar) {
    return '#'
  }
  const { chrom, pos, del, ins } = props.seqvar
  const urlRelease = props.seqvar.genomeBuild === 'grch37' ? 'hg19' : 'hg38'
  return `https://franklin.genoox.com/clinical-db/variant/snp/chr${chrom.replace(
    'chr',
    ''
  )}-${pos}-${del}-${ins}-${urlRelease}`
})

/** Open the variant locus in JBrowse 2 by passing a session spec in the URL. */
const jumpToLocus = () => {
  const chrPrefixed = props.seqvar?.chrom.startsWith('chr')
    ? props.seqvar?.chrom
    : `chr${props.seqvar?.chrom}`
  const assembly = props.seqvar?.genomeBuild === 'grch38' ? 'hg38' : 'hg19'
  const start = props.seqvar?.pos ?? 0
  const end = start + (props.seqvar?.del?.length ?? 1)
  const spec = {
    name: 'REEV',
    views: [
      {
        type: 'LinearGenomeView',
        loc: `${chrPrefixed}:${start}..${end}`,
        assembly,
        tracks: [`${assembly}-refseq`]
      }
    ]
  }
  const baseUrl = urlConfig.baseUrlJbrowse ?? 'https://jbrowse.neuropedialab.org'
  window.open(`${baseUrl}/?session=spec-${encodeURIComponent(JSON.stringify(spec))}`, '_blank')
}

interface Linkout {
  href: string
  label: string
}

const genomeBrowsers = computed<Linkout[]>(() => {
  return [
    { label: 'ENSEMBL', href: ensemblLinkout.value },
    { label: 'UCSC', href: ucscLinkout.value }
  ]
})

const resources = computed<Linkout[]>(() => {
  return [
    { label: 'DGV', href: dgvLinkout.value },
    { label: 'gnomAD', href: gnomadLinkout.value },
    { label: 'varsome', href: varsomeLinkout.value },
    { label: 'genoox Franklin', href: franklinLinkout.value },
    { label: 'MutationTaster 85', href: mt85Linkout.value },
    { label: 'MutationTaster 2021', href: mt2021Linkout.value }
  ]
})
</script>

<template>
  <template v-if="seqvar === undefined || varAnnos === undefined">
    <v-skeleton-loader type="card" />
  </template>
  <template v-else>
    <v-card>
      <v-card-title class="pb-0 pr-2">
        Variant Tools
        <DocsLink anchor="variant-tools" />
      </v-card-title>

      <v-card-subtitle class="text-overline"> Genome Browsers </v-card-subtitle>
      <v-card-text class="pt-3">
        <v-btn
          v-for="linkout in genomeBrowsers"
          :key="linkout.label"
          :href="linkout.href"
          target="_blank"
          prepend-icon="mdi-launch"
          variant="tonal"
          rounded="sm"
          class="mr-2"
        >
          {{ linkout.label }}
        </v-btn>
      </v-card-text>

      <v-card-subtitle class="text-overline"> Other Resources </v-card-subtitle>
      <v-card-text class="pt-3">
        <v-btn
          v-for="linkout in resources"
          :key="linkout.label"
          :href="linkout.href"
          target="_blank"
          prepend-icon="mdi-launch"
          variant="tonal"
          rounded="sm"
          class="mr-2"
        >
          {{ linkout.label }}
        </v-btn>
      </v-card-text>

      <v-card-actions>
        <v-btn prepend-icon="mdi-launch" @click.prevent="jumpToLocus()"> Jump in JBrowse </v-btn>
      </v-card-actions>
    </v-card>
  </template>
</template>
