import { BibLatexParser, CSLExporter, type CSLEntry } from 'biblatex-csl-converter';
// @ts-expect-error this plugin provides no type info
import CSL from 'citeproc';
// @ts-expect-error this plugin provides no type info
import parser from './parser';
import ieee from '@/scripts/markdown/Citations/ieee.csl?raw';
import enUS from '@/scripts/markdown/Citations/en-US.xml?raw';
import { type Options as MarkdownItOptions } from 'markdown-it';
import type MarkdownIt from 'markdown-it';
import type { Token } from 'markdown-it/index.js';
import type { BibData, Context, Options } from './type';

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
  const { bibData, citeproc } = loadFiles(options);
  const context: Context = { options, bibData, citeproc };

  const parse = parser(context);

  // Parsing / tokenization
  md.inline.ruler.after('image', 'biblatex_reference', parse.reference);
  md.block.ruler.after('reference', 'biblatex_bibliography', parse.bibliography, {
    alt: ['paragraph', 'reference'],
  });

  if (_options.appendBibliography) {
    md.core.ruler.push('biblatex_append_bibliography', parse.appendBibliography);
  }

  // Rendering
  md.renderer.rules.biblatex_reference = GetRenderer(context);
}

function loadFiles(options: Options): { bibData: BibData, citeproc: CSL.Engine } {

  // item id: bib short name entry

  const bibResult = new BibLatexParser(options.bibliography).parse();
  const cslParseResult = new CSLExporter(bibResult.entries).parse();

  // mapping from bib short name to CSL entry
  const bibEntry_CSL: Record<string, CSLEntry> = {};
  for (const [idx, entry] of Object.entries(bibResult.entries)) {
    if (entry.entry_key) {
      bibEntry_CSL[entry.entry_key] = cslParseResult[idx];
      cslParseResult[idx].id = entry.entry_key; // Ensure CSL entry has the same id as the BibTeX key
    }
  }
  // bib short name entries
  const bib_short_names = Object.keys(bibEntry_CSL);
  if (bibResult.errors.length > 0) {
    throw new Error(
      `Could not parse bibtex file, because of the following errors: \n${JSON.stringify(
        bibResult.errors
      )}`
    );
  }

  const idList: Record<string, string> = {};
  for (const [id, entry] of Object.entries(bibResult.entries)) {
    if (entry.entry_key) {
      idList[entry.entry_key] = id;
    }
  }

  const style = options.csl;
  const locale = options.locale;
  const lang = options.lang;
  const sys = {
    retrieveLocale: () => locale,
    retrieveItem: (bib_entry: string) => {
      const ret = bibEntry_CSL[bib_entry];
      if (!ret) { console.error(`Missing CSL entry for BibTeX key: ${bib_entry}`) }
      return ret;
    },
  };
  const citeproc = new CSL.Engine(sys, style, lang);
  citeproc.updateItems(bib_short_names);
  return {
    bibData: {
      ids: bib_short_names,
      cslParseResult,
      style,
      locale,
      sys,
    },
    citeproc,
  };
}

function GetRenderer(context: Context) {
  const render = (tokens: Token[], idx: number, options: MarkdownItOptions, env: any) => {
    // Sanity check for when a different parser is being used
    // if (env.bib === undefined) {
    //   env.bib = {};
    // }

    // if (env.bib.currentRefs === undefined) {
    //   env.bib.currentRefs = [];
    // }

    // if (env.bib.counter === undefined) {
    //   env.bib.counter = 1;
    // }

    // if (!env.precedingCitations) {
    //   env.precedingCitations = [];
    // }

    // if (!env.formatted) {
    //   env.formatted = [];
    // }

    // const currentCitation = tokens[idx].meta.citation;
    // const [errors, clusters] = context.citeproc.processCitationCluster(
    //   currentCitation,
    //   env.precedingCitations,
    //   []
    // );

    // if (errors.length > 0) {
    //   console.error("Errors processing citation cluster:", errors);
    //   return `<span class="citation error">Error processing citation</span>`;
    // }

    // let index = 0;
    // for (; index < env.precedingCitations.length; index++) {
    //   if (env.precedingCitations[index][0] === clusters[0][2]) {
    //     // 出现重复的 clusterID，说明从这一项开始（包含该项）往后要替换为 clusters 中的内容
    //     env.precedingCitations.length = index; // 截断
    //     env.formatted.length = index; // 截断
    //     break;
    //   }
    // }
    // for (const [noteIndex, formatted, clusterID] of clusters) {
    //   env.precedingCitations.push([clusterID, noteIndex]);
    //   env.formatted.push(formatted);
    // }
    // const [meta, bibEntries] = context.citeproc.makeBibliography();
    // const references = new Array<{id: string, html: string}>();
    // env.references = (bibEntries as Array<string>).forEach((html, idx) => {
    //   const id = meta.entry_ids[idx];
    //   references.push({ id, html });
    // });
    // env.references = references;

    const meta = tokens[idx].meta;
    const citationItems = meta.items as Array<{id: string}>; // citationItems contains the Ids and other information of the cited entries
    return `<a class="citation" href="#references" data-cites="${citationItems.map(item => item.id).join(" ")}">${env.bib.formatted[meta.index]}</a>`; // build the HTML for the citation link
  }
  return render;
}
