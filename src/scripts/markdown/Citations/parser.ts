import type { Context } from "./types";
import type { StateBlock, StateCore, StateInline } from "markdown-it/index.js";

export default function(context: Context) {
  const {
    suppressAuthorMark,
    authorOnlyMark,
    compositeMark,
    infixMark,
    bibliographyMark,
  } = context.options;

  const marks = [suppressAuthorMark, authorOnlyMark, compositeMark]
    .map((mark) => mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const validCitation = new RegExp(`(?<=^\\[)((${marks})?@)(.+?)[^](?=])`);

  function reference(state: StateInline) {
    const { pos, posMax, src } = state;

    if (state.env.bib === undefined) {
      state.env.bib = {
        refs: [],
      };
    }

    if (pos + 4 > posMax) {
      return false;
    }

    const match = src.slice(pos).match(validCitation);

    if (match === null) {
      return false;
    }

    if (match[0].slice(0, suppressAuthorMark.length) === suppressAuthorMark) {
      return processReference(state, match[0], 'suppress-author');
    }

    if (match[0].slice(0, authorOnlyMark.length) === authorOnlyMark) {
      return processReference(state, match[0], 'author-only');
    }

    if (match[0].slice(0, compositeMark.length) === compositeMark) {
      return processReference(state, match[0], 'composite');
    }

    return processReference(state, match[0]);
  }

  function processReference(state: StateInline, ref: string, mode?: string) {
    let infix: string|null = null;
    const citationItems = ref.split(';').map((rawItem) => {
      const item = rawItem.trim();

      const label = item.split('{')[0].split('#')[0].split('@')[1];
      const findLocator = item.match(/(?<=#)(.+?)(?=({|$))/) || [];
      const findAffixes = item.match(/(?<={)(.+?)(?=})/g) || [];

      let prefix = findAffixes[0];
      if (mode === 'composite') {
        if (infix === null) {
          const [foundInfix] = findAffixes.filter((i) => i[0] === infixMark);
          infix = (foundInfix || '').slice(1);
        }

        [prefix] = findAffixes.filter((i) => i[0] !== infixMark[0]);
      }

      return {
        label,
        id: label,
        number: state.env.bib.refs.length,
        prefix,
        locator: findLocator[0],
      };
    });

    if (!state.env.bib.precedingCitations) {
      state.env.bib.precedingCitations = [];
    }

    if (!state.env.bib.formatted) {
      state.env.bib.formatted = [];
    }

    const citation = {
      citationItems,
      properties: {
        noteIndex: state.env.bib.refs.length,
        mode: mode,
        infix: infix
      }
    };

    const [ /* errors */, clusters] = context.citeproc.processCitationCluster(
      citation,
      state.env.bib.precedingCitations,
      []
    );

    let index = 0;
    for (; index < state.env.bib.precedingCitations.length; index++) {
      if (state.env.bib.precedingCitations[index][0] === clusters[0][2]) {
        // 出现重复的 clusterID，说明从这一项开始（包含该项）往后要替换为 clusters 中的内容
        state.env.bib.precedingCitations.length = index; // 截断
        state.env.bib.formatted.length = index; // 截断
        break;
      }
    }

    for (const [noteIndex, formatted, clusterID] of clusters) {
      state.env.bib.precedingCitations.push([clusterID, noteIndex]);
      state.env.bib.formatted.push(formatted);
    }

    const [meta, bibEntries] = context.citeproc.makeBibliography();
    const references: { id: string, html: string }[] = [];
    state.env.references = (bibEntries).forEach((html: string, idx: number) => {
      const id = meta.entry_ids[idx];
      references.push({ id, html });
    });
    state.env.references = references;

    const token = state.push('biblatex_reference', '', 0);
    token.meta = {
      ref: `[${ref}]`,
      index: state.env.bib.formatted.length - 1,
      items: citationItems,
      // citation: {
      //   citationItems,
      //   properties: {
      //     noteIndex: 0,
      //     mode,
      //     infix,
      //   },
      // },
    };

    state.env.bib.refs.push(token.meta);
    state.pos += ref.length + 2;

    return true;
  }

  function bibliography(state: StateBlock, startLine: number) {
    const start = state.bMarks[startLine] + state.tShift[startLine];

    const foundMark = state.src.slice(start, start + bibliographyMark.length) === bibliographyMark;

    if (!foundMark) {
      return false;
    }

    state.push('biblatex_bibliography_open', '', 1);
    state.push('biblatex_bibliography_contents', '', 0);
    state.push('biblatex_bibliography_close', '', -1);

    state.line += 1;

    return true;
  }

  function appendBibliography(state: StateCore) {
    state.tokens.push(new state.Token('biblatex_bibliography_open', '', 1));
    state.tokens.push(new state.Token('biblatex_bibliography_contents', '', 0));
    state.tokens.push(new state.Token('biblatex_bibliography_close', '', -1));

    return true;
  }

  return {
    reference,
    bibliography,
    appendBibliography,
  };
}
