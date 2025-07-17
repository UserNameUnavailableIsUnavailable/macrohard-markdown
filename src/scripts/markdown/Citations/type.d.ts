import { type CSLEntry, type CSLOutput } from 'biblatex-csl-converter';
import CSL from 'citeproc';

export type Options = {
  containerId?: string,
  bibliography: string,
  lang: string,
  locale: string,
  csl: string,
  allowMissingRefs: boolean,
  suppressAuthorMark: string,
  authorOnlyMark: string,
  compositeMark: string,
  infixMark: string,
  bibliographyMark: string,
  bibliographyTitle: string,
  wrapBibliography: boolean,
  bibliographyContentsWrapper: string,
  bibliographyEntryWrapper: string,
  linkToBibliography: boolean,
  appendBibliography: boolean,
};

type BibData = {
  ids: string[],
  cslParseResult: CSLOutput,
  style: string,
  locale: string,
  sys: {
    retrieveLocale: () => string,
    retrieveItem: (bib_entry: string) => CSLEntry | undefined,
  },
}

type Context = {
  options: Options,
  bibData: BibData,
  citeproc: CSL.Engine,
};

