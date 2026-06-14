// eslint-disable-next-line @typescript-eslint/triple-slash-reference
import { Cite, plugins } from "@citation-js/core";
// Import plugin as side effect to ensure registration in SSR
import "@citation-js/plugin-bibtex";
import CSL from 'citeproc';
import parser from './parser';
import ieee from '@/assets/scripts/markdown/Citations/ieee.csl?raw';
import enUS from '@/assets/scripts/markdown/Citations/en-US.xml?raw';
import { type Options as MarkdownItOptions } from 'markdown-it';
import type MarkdownIt from 'markdown-it';
import type { Token } from 'markdown-it/index.js';
import type { Context, Options } from './types';

const default_locale = enUS;
const default_csl = ieee;

const DEFAULT_OPTIONS: Options = {
  // biblatex contents
  bibliography: "",

  // Change locale for displaying references and bibliography (.xml)
  // See: https://github.com/citation-style-language/locales
  lang: 'en-US',
  locale: default_locale,

  // Change citation style for displaying references and bibliography (.csl)
  // See: https://github.com/citation-style-language/styles
  csl: default_csl,

  // Don't throw errors if references are missing
  allowMissingRefs: false,

  // Which mark to use for suppress-author (don't show author)
  suppressAuthorMark: '-',

  // Which mark to use for author-only (only show author)
  authorOnlyMark: '!',

  // Which mark to use for composite (inline text citation, i.e. without parentheses)
  compositeMark: '~',

  // Which mark to use to signify an infix text for composite citations
  infixMark: '^',

  // Mark for placement of bibliography layout
  // (choose carefully to prevent collissions with other tokens)
  bibliographyMark: '[bibliography]',

  // Replace bibliography title element
  bibliographyTitle: '<h2 class="bibliography-title">Bibliography</h2>',

  // Wrap bibliography in a div
  wrapBibliography: true,

  // Element that wraps bibliography contents
  bibliographyContentsWrapper: 'div',

  // Element that wraps bibliography entry
  bibliographyEntryWrapper: 'div',

  // Whether or not to add anchor tags from citations to bibliography items
  linkToBibliography: true,

  // Whether or not to always append a bibliography at the end of a file
  // Note: the order in which you add this plugin in relation to others may matter!
  appendBibliography: false,
};

export default function (md: MarkdownIt, _options: Partial<Options> = {}) {
  const options: Options = { ...DEFAULT_OPTIONS };
  for (const key in _options) {
    const value = _options[key as keyof Options];
    if (value != null) { // 忽略 undefined 和 null
      // @ts-expect-error too many possible types
      options[key as keyof Options] = value;
    }
  }
  const citeproc = createProcessor(options);
  const context = {
      options,
      citeproc,
  }
  const parse = parser(context);

  // Parsing / tokenization
  md.inline.ruler.after('image', 'biblatex_reference', parse.reference);
  md.block.ruler.after('reference', 'biblatex_bibliography', parse.bibliography, {
    alt: ['paragraph', 'reference'],
  });

  md.core.ruler.after('inline', 'biblatex_bibliography_tail', parse.bibliographyTail);

  // Rendering
  md.renderer.rules.biblatex_reference = GetRenderer();
  md.renderer.rules.biblatex_bibliography_open = () => '<div class="bibliography">\n';
  md.renderer.rules.biblatex_bibliography_close = () => '</div>\n';
  md.renderer.rules.biblatex_bibliography_entry = (tokens: Token[], idx: number) => {
    const meta = tokens[idx].meta as { id?: string, html?: string };
    return `<div id="ref-${meta.id ?? ''}">${meta.html ?? ''}</div>\n`;
  };
}

function createProcessor(options: Options) {
  const cite = new Cite(options.bibliography);
const cslItems = cite.get({ type: "json" }) as unknown[];

// Build ID → item map
const itemsById: Record<string, string> = {};
for (const item of cslItems) {
  //@ts-expect-error complex object structure
  itemsById[item.id] = item;
}

  const style = options.csl;
  const locale = options.locale;
  const lang = options.lang;
  const sys = {
    retrieveLocale: () => locale,
    retrieveItem: (bibEnt: string) => {
      const ret = itemsById[bibEnt];
      if (!ret) { console.error(`Missing CSL entry for BibTeX key: ${bibEnt}`) }
      return ret;
    },
  };
  //@ts-expect-error citeproc does not have type info
  const citeproc = new CSL.Engine(sys, style, lang);
  return citeproc;
}

function GetRenderer() {
  const render = (tokens: Token[], idx: number, options: MarkdownItOptions, env: unknown) => {
    const meta = tokens[idx].meta;
    const citationItems = meta.items as Array<{id: string}>; // citationItems contains the Ids and other information of the cited entries
    const _env = env as { bib: { formatted: string[] } };
    return `<a class="citation" data-cites="${citationItems.map(item => item.id).join(" ")}">${_env.bib.formatted[meta.index]}</a>`; // build the HTML for the citation link
  }
  return render;
}
