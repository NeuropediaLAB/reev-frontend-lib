<!--
This component displays related literature using the PubTator 3 API.
-->
<script setup lang="ts">
import { DateTime } from 'luxon'
import { onMounted, ref, watch } from 'vue'
import { useTheme } from 'vuetify'

import { Record as GeneInfoRecord } from '../../pbs/annonars/genes/base'
import {
  type Annotation,
  type AnnotationLocation,
  AnnotationType,
  usePubtatorStore
} from '../../stores/pubtator'
import { StoreState } from '../../stores/types'
import DocsLink from '../DocsLink/DocsLink.vue'

/** This component's props. */
const props = withDefaults(
  defineProps<{
    /** Gene information */
    geneInfo?: GeneInfoRecord
    /** Disable loading via `pubtatorStore` (e.g., for use in storybooks) */
    skipLoadViaStore?: boolean
    /** Render minimized: body collapsed, expanded by clicking the title */
    collapsible?: boolean
  }>(),
  {
    geneInfo: undefined,
    skipLoadViaStore: false,
    collapsible: false
  }
)

/** This component's emits. */
const emit = defineEmits<{
  /** An error occured, e.g., communicating with server. */
  error: [msg: string]
}>()

/** Vuetify theme. */
const theme = useTheme()

/** Show all results */
const showAllResults = ref(false)
/** Whether the body of a collapsible card is expanded. */
const open = ref(!props.collapsible)
/** HGNC symbol of the gene whose literature is currently loaded. */
const loadedSymbol = ref<string | undefined>(undefined)

/** The PubTator store. */
const pubtatorStore = usePubtatorStore()

/** Any error message to display. */
const errorMessage = ref<string | undefined>(undefined)

/** Mapping from annotation type to VChip color. */
const TYPE_TO_CHIP_COLOR: { [key: string]: string } = {
  [AnnotationType.Disease]: 'orange',
  [AnnotationType.Gene]: '#8B2595',
  [AnnotationType.Chemical]: 'green',
  [AnnotationType.Species]: 'blue',
  [AnnotationType.Variant]: 'red',
  [AnnotationType.CellLine]: 'teal'
}

/** Mapping from annotation type to raw CSS color in light mode. */
const TYPE_TO_RAW_COLOR_LIGHT: { [key: string]: string } = {
  [AnnotationType.Disease]: '#ffe0b2',
  [AnnotationType.Gene]: '#e1bee7',
  [AnnotationType.Chemical]: '#c8e6c9',
  [AnnotationType.Species]: '#dcf1fc',
  [AnnotationType.Variant]: '#d7ccc8',
  [AnnotationType.CellLine]: '#b2ebf2'
}

/** Mapping from annotation type to raw CSS color in dark mode. */
const TYPE_TO_RAW_COLOR_DARK: { [key: string]: string } = {
  [AnnotationType.Disease]: '#9c6b24',
  [AnnotationType.Gene]: '#743d7d',
  [AnnotationType.Chemical]: '#5c7d5e',
  [AnnotationType.Species]: '#577c99',
  [AnnotationType.Variant]: '#853a3a',
  [AnnotationType.CellLine]: '#4e8c94'
}

/** Mapping from annotation type to raw CSS color. */
let TYPE_TO_RAW_COLOR =
  theme.global.current.value.dark === true
    ? { ...TYPE_TO_RAW_COLOR_DARK }
    : { ...TYPE_TO_RAW_COLOR_LIGHT }

/** Mapping from annotation type to CSS font color in light mode. */
const TYPE_TO_FONT_COLOR_LIGHT: { [key: string]: string } = {
  [AnnotationType.Disease]: '#ff9800',
  [AnnotationType.Gene]: '#673ab7',
  [AnnotationType.Chemical]: '#4caf50',
  [AnnotationType.Species]: '#2196f3',
  [AnnotationType.Variant]: '#5d4037',
  [AnnotationType.CellLine]: '#50b4b4'
}
/** Mapping from annotation type to CSS font color in dark mode. */
const TYPE_TO_FONT_COLOR_DARK: { [key: string]: string } = {
  [AnnotationType.Disease]: '#e8d4b7',
  [AnnotationType.Gene]: '#edcef2',
  [AnnotationType.Chemical]: '#caedcc',
  [AnnotationType.Species]: '#bedef7',
  [AnnotationType.Variant]: '#fcd7d7',
  [AnnotationType.CellLine]: '#c1f1f7'
}

/** Mapping from annotation type to CSS font color. */
let TYPE_TO_FONT_COLOR =
  theme.global.current.value.dark === true
    ? { ...TYPE_TO_FONT_COLOR_DARK }
    : { ...TYPE_TO_FONT_COLOR_LIGHT }

/** Helper that returns `Annotation.text` if name is just a number or empty. */
const annotationName = (annotation: Annotation) => {
  if (!annotation?.name?.length || annotation.name.match(/^\d+$/)) {
    return annotation.text
  }
  return annotation.name
}

/** Extract and normalize annotation from passage. */
const extractPassageAnnotations = (passage: any): Annotation[] => {
  const result: Annotation[] = []
  for (const annotation of passage.annotations) {
    result.push({
      type: annotation.infons.type as AnnotationType,
      name: annotation.infons.name,
      text: annotation.text,
      locations: annotation.locations as AnnotationLocation[]
    })
  }
  return result
}

/** Extract and normalize annotations from abstract. */
const extractAnnotations = (abstract: any): Annotation[] => {
  const seen: Set<string> = new Set()
  const annotations: Annotation[] = []
  for (const passage of abstract?.passages ?? []) {
    for (const annotation of extractPassageAnnotations(passage)) {
      if (seen.has(annotation.name ?? annotation.text ?? '')) {
        continue
      }
      annotations.push(annotation)
      seen.add(annotation.name ?? annotation.text ?? '')
    }
  }
  return annotations
}

/** Load the information from PubTator 3 API via local proxy. */
const loadPubTator = async () => {
  if (props.skipLoadViaStore) {
    return // data is set into store elsewhere, e.g., storybook
  }
  // don't fetch while the card is rendered minimized
  if (props.collapsible && !open.value) {
    return
  }
  try {
    await pubtatorStore.initialize(props.geneInfo?.hgnc?.symbol)
    loadedSymbol.value = props.geneInfo?.hgnc?.symbol
  } catch (e) {
    emit('error', `Error loading PubTator 3 data: ${e}`)
    errorMessage.value = `Error loading PubTator 3 data: ${e}`
  }
}

/** Toggle the body when the card is rendered collapsible. */
const onTitleClick = () => {
  if (props.collapsible) {
    open.value = !open.value
  }
}

/** Local type for storing Location and annotation, location on top level. */
interface LocationAnnotation {
  /** The location of the annotation. */
  location: AnnotationLocation
  /** The annotation. */
  annotation: Annotation
}

/** Returns "inner" HTML with highlighting for annotation. */
const highlight = (text: string, annotations: Annotation[], baseOffset: number): string => {
  // get list of all annotations
  const locationAnnotations: LocationAnnotation[] = []
  for (const annotation of annotations) {
    for (const location of annotation.locations) {
      locationAnnotations.push({
        location: location,
        annotation: annotation
      })
    }
  }
  locationAnnotations.sort((a, b) => a.location.offset - b.location.offset)

  // now process all annotations
  const arr: string[] = []
  let prevEnd = 0
  for (const locationAnnotation of locationAnnotations) {
    if (prevEnd > locationAnnotation.location.offset) {
      continue // skip overlapping annotations
    }

    // push text before annotation
    const textStart = prevEnd
    const textEnd = locationAnnotation.location.offset
    if (textStart != textEnd) {
      arr.push(text.slice(textStart - baseOffset, textEnd - baseOffset))
    }

    // push annotation
    const annoStart = locationAnnotation.location.offset
    const annoEnd = locationAnnotation.location.offset + locationAnnotation.location.length
    arr.push(
      `<span style="
        background-color: ${TYPE_TO_RAW_COLOR[locationAnnotation.annotation.type]};
        color: ${TYPE_TO_FONT_COLOR[locationAnnotation.annotation.type]};
        border-radius: 5px;
        padding-left: 5px;
        padding-right: 5px;">`
    )
    arr.push(text.slice(annoStart - baseOffset, annoEnd - baseOffset))
    arr.push('</span>')

    prevEnd = annoEnd
  }

  // push remaining text
  if (prevEnd < text.length) {
    arr.push(text.slice(prevEnd - baseOffset))
  }

  return arr.join('')
}

// Load information on mount.
onMounted(loadPubTator)
// Load information when the gene symbol changes.
watch(
  () => props.geneInfo?.hgnc?.symbol,
  () => {
    loadedSymbol.value = undefined
    loadPubTator()
  }
)
// Load the literature upon first expansion of a minimized card.
watch(open, (isOpen) => {
  if (isOpen && loadedSymbol.value !== props.geneInfo?.hgnc?.symbol) {
    loadPubTator()
  }
})
// Reload template when theme changes.
watch(
  () => theme.global.current.value,
  () => {
    TYPE_TO_RAW_COLOR =
      theme.global.current.value.dark === true
        ? { ...TYPE_TO_RAW_COLOR_DARK }
        : { ...TYPE_TO_RAW_COLOR_LIGHT }
    TYPE_TO_FONT_COLOR =
      theme.global.current.value.dark === true
        ? { ...TYPE_TO_FONT_COLOR_DARK }
        : { ...TYPE_TO_FONT_COLOR_LIGHT }
  }
)
</script>

<template>
  <!-- no HGNC symbol => display loader -->
  <template v-if="!geneInfo?.hgnc?.symbol">
    <v-skeleton-loader class="mt-3 mx-auto border" type="heading,subtitle,text,text" />
  </template>

  <!-- otherwise, display actual card -->
  <template v-else>
    <v-card>
      <v-card-title
        class="pb-0 pr-2"
        :class="{ 'cursor-pointer': collapsible }"
        :title="collapsible ? (open ? 'Hide' : 'Show') : undefined"
        @click="onTitleClick"
      >
        Literature
        <DocsLink anchor="literature" />
        <v-icon v-if="collapsible" size="small" class="ml-2">
          {{ open ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
        </v-icon>
      </v-card-title>
      <v-expand-x-transition>
        <div v-if="open">
          <v-card-subtitle class="text-overline"> Top results from PubTator 3 </v-card-subtitle>
      <v-card-text class="pt-3">
        <v-alert v-if="errorMessage" type="error" dismissible>
          {{ errorMessage }}
        </v-alert>
        <div
          v-if="!errorMessage && pubtatorStore.storeState !== StoreState.Active"
          class="text-center"
        >
          <v-progress-circular indeterminate />
        </div>
        <div v-else>
          <div v-if="showAllResults">
            <div
              v-for="(pmid, idx) in Object.keys(pubtatorStore.searchResults)"
              :key="pmid"
              :class="{ 'mt-3 pt-3 border-top': idx > 0 }"
            >
              <span>
                #{{ idx + 1 }}
                &middot;
                <a
                  :href="`https://pubmed.ncbi.nlm.nih.gov/${pubtatorStore.searchResults[pmid]?.abstract?.pmid}/`"
                  target="_blank"
                >
                  {{ pubtatorStore.searchResults[pmid]?.abstract?.pmid }}
                  <small><v-icon>mdi-launch</v-icon></small>
                </a>
                &middot;
                {{ pubtatorStore.searchResults[pmid]?.abstract?.journal }}
                &middot;
                {{
                  DateTime.fromISO(pubtatorStore.searchResults[pmid]?.abstract?.date).toFormat(
                    'yyyy/MM/dd'
                  )
                }}
              </span>

              <div
                v-for="passage in pubtatorStore.searchResults[pmid]?.abstract?.passages"
                :key="passage.offset"
              >
                <div v-if="passage.infons.type === 'title'">
                  <div class="text-h6">
                    <!-- eslint-disable vue/no-v-html -->
                    <span
                      v-html="
                        highlight(passage.text, extractPassageAnnotations(passage), passage.offset)
                      "
                    />
                    <!-- eslint-enable -->
                  </div>
                  <div
                    class="text-body-2"
                    :class="{
                      'text-grey-lighten-1': theme.global.current.value.dark,
                      'text-grey-darken-1': !theme.global.current.value.dark
                    }"
                  >
                    {{ pubtatorStore.searchResults[pmid]?.abstract?.authors.join(', ') }}
                  </div>
                </div>
                <div v-else-if="passage.infons.type === 'abstract'">
                  <div class="text-body-2">
                    <!-- eslint-disable vue/no-v-html -->
                    <span
                      v-html="
                        highlight(passage.text, extractPassageAnnotations(passage), passage.offset)
                      "
                    />
                    <!-- eslint-enable -->
                  </div>
                </div>
              </div>

              <div
                v-if="extractAnnotations(pubtatorStore.searchResults[pmid]?.abstract).length > 0"
              >
                <template
                  v-for="(annotation, idxInner) in extractAnnotations(
                    pubtatorStore.searchResults[pmid]?.abstract
                  )"
                  :key="idxInner"
                >
                  <v-chip
                    :text="annotationName(annotation)"
                    :title="`'${annotation.text}' (${annotation.type})`"
                    :color="TYPE_TO_CHIP_COLOR[annotation.type]"
                    class="mt-3"
                    :class="{ 'ml-1': idxInner > 0 }"
                  />
                </template>
              </div>
            </div>
          </div>
          <div v-else>
            <div
              v-for="(pmid, idx) in Object.keys(pubtatorStore.searchResults).slice(0, 2)"
              :key="pmid"
              :class="{ 'mt-3 pt-3 border-top': idx > 0 }"
            >
              <span>
                #{{ idx + 1 }}
                &middot;
                <a
                  :href="`https://pubmed.ncbi.nlm.nih.gov/${pubtatorStore.searchResults[pmid]?.abstract?.pmid}/`"
                  target="_blank"
                >
                  {{ pubtatorStore.searchResults[pmid]?.abstract?.pmid }}
                  <small><v-icon>mdi-launch</v-icon></small>
                </a>
                &middot;
                {{ pubtatorStore.searchResults[pmid]?.abstract?.journal }}
                &middot;
                {{
                  DateTime.fromISO(pubtatorStore.searchResults[pmid]?.abstract?.date).toFormat(
                    'yyyy/MM/dd'
                  )
                }}
              </span>

              <div
                v-for="passage in pubtatorStore.searchResults[pmid]?.abstract?.passages"
                :key="passage.offset"
              >
                <div v-if="passage.infons.type === 'title'">
                  <div class="text-h6">
                    <!-- eslint-disable vue/no-v-html -->
                    <span
                      v-html="
                        highlight(passage.text, extractPassageAnnotations(passage), passage.offset)
                      "
                    />
                    <!-- eslint-enable -->
                  </div>
                  <div
                    class="text-body-2"
                    :class="{
                      'text-grey-lighten-1': theme.global.current.value.dark,
                      'text-grey-darken-1': !theme.global.current.value.dark
                    }"
                  >
                    {{ pubtatorStore.searchResults[pmid]?.abstract?.authors.join(', ') }}
                  </div>
                </div>
                <div v-else-if="passage.infons.type === 'abstract'">
                  <div class="text-body-2">
                    <!-- eslint-disable vue/no-v-html -->
                    <span
                      v-html="
                        highlight(passage.text, extractPassageAnnotations(passage), passage.offset)
                      "
                    />
                    <!-- eslint-enable -->
                  </div>
                </div>
              </div>

              <div
                v-if="extractAnnotations(pubtatorStore.searchResults[pmid]?.abstract).length > 0"
              >
                <template
                  v-for="(annotation, idxInner) in extractAnnotations(
                    pubtatorStore.searchResults[pmid]?.abstract
                  )"
                  :key="idxInner"
                >
                  <v-chip
                    :text="annotationName(annotation)"
                    :title="`'${annotation.text}' (${annotation.type})`"
                    :color="TYPE_TO_CHIP_COLOR[annotation.type]"
                    class="mt-3"
                    :class="{ 'ml-1': idxInner > 0 }"
                  />
                </template>
              </div>
            </div>
          </div>
        </div>
      </v-card-text>

      <v-card-actions>
        <v-btn
          :append-icon="showAllResults ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          @click="showAllResults = !showAllResults"
        >
          {{ showAllResults ? 'Show less' : 'Show more' }}
        </v-btn>
        <v-btn
          :href="`https://www.ncbi.nlm.nih.gov/research/pubtator3/docsum?text=@GENE_${geneInfo?.hgnc?.symbol}`"
          target="_blank"
          prepend-icon="mdi-launch"
        >
          PubTator 3
        </v-btn>
        </v-card-actions>
        </div>
      </v-expand-x-transition>
    </v-card>
  </template>
</template>

<style scoped>
.border-top {
  border-top: 1px solid #bbb;
}
</style>
