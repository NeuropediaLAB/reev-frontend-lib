import { urlConfig } from '../../lib/urlConfig'
import type { SearchResult } from './types'

/**
 * Client for PubTator V3 API queries.
 */
export class PubtatorClient {
  /** API base URL to use in this client instance. */
  private apiBaseUrl: string

  /**
   * @param apiBaseUrl
   *            API base to the backend, excluding trailing `/`.
   *            The default is declared in '@/lib/urlConfig`.
   */
  constructor(apiBaseUrl?: string) {
    if (apiBaseUrl !== undefined || urlConfig.baseUrlPubtator !== undefined) {
      // @ts-ignore
      this.apiBaseUrl = apiBaseUrl ?? urlConfig.baseUrlPubtator
    } else {
      throw new Error('Configuration error: API base URL not configured')
    }
  }

  /**
   * Perform search for the given HGNC symbol.
   *
   * @param hgncSymbol HGNC symbol to search for.
   * @returns Promise for the search results.
   * @throws Error if the search fails.
   */
  async performSearch(hgncSymbol: string): Promise<{ [key: string]: SearchResult }> {
    const url = `${this.apiBaseUrl}/search/?text=@GENE_${hgncSymbol}`
    const searchRes = await fetch(url, {
      method: 'GET'
    })
    if (!searchRes.ok) {
      throw new Error(`Error running PubTator 3 search: ${searchRes.statusText}`)
    }
    const searchData = await searchRes.json()

    // Then, extract PMID list and retrieve biocjson for the PMIDs
    const pmids: string[] = searchData!.results!.map((doc: any) => doc.pmid)
    const exportRes = await fetch(
      `${this.apiBaseUrl}/publications/export/biocjson` + `?pmids=${pmids.join(',')}`
    )
    if (!exportRes.ok) {
      throw new Error(`Error running PubTator 3 export: ${exportRes.statusText}`)
    }
    const exportDataText = await exportRes.text()
    const exportDataLines = exportDataText.split(/\n/)

    // Zip search results and exports into searchResults
    const searchResults: { [key: string]: SearchResult } = {}
    for (const searchDataRecord of searchData.results) {
      searchResults[searchDataRecord.pmid] = {
        searchResult: searchDataRecord,
        abstract: undefined
      }
    }
    // The PubTator 3 `export/biocjson` endpoint may return one JSON object per
    // line or a single object with a `PubTator3` array of documents. Flatten
    // both shapes before zipping them with the search results.
    const exportDataRecords: any[] = []
    for (const exportDataLine of exportDataLines) {
      if (!exportDataLine) {
        continue
      }
      const exportDataRecord = JSON.parse(exportDataLine)
      if (exportDataRecord?.PubTator3 && Array.isArray(exportDataRecord.PubTator3)) {
        exportDataRecords.push(...exportDataRecord.PubTator3)
      } else {
        exportDataRecords.push(exportDataRecord)
      }
    }
    for (const exportDataRecord of exportDataRecords) {
      if (exportDataRecord && searchResults[exportDataRecord.pmid]) {
        searchResults[exportDataRecord.pmid].abstract = exportDataRecord
      }
    }

    return searchResults
  }
}
