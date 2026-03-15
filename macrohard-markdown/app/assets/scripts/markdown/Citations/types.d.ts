import type CSL from "citeproc";

export type Options = {
  containerId?: string;
  bibliography: string;
  lang: string;
  locale: string;
  csl: string;
  allowMissingRefs: boolean;
  suppressAuthorMark: string;
  authorOnlyMark: string;
  compositeMark: string;
  infixMark: string;
  bibliographyMark: string;
  bibliographyTitle: string;
  wrapBibliography: boolean;
  bibliographyContentsWrapper: string;
  bibliographyEntryWrapper: string;
  linkToBibliography: boolean;
  appendBibliography: boolean;
};

type Context = {
  options: Options;
  citeproc: CSL.Engine;
};
