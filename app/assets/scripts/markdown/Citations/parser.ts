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
  // Match citations of the form [@key] / [-@key] / [!@key] / [~@key] at the current inline position.
  // IMPORTANT: anchor with ^ so we don't accidentally match a later citation and push a token at the wrong pos.
  const validCitation = new RegExp(`^\\[((?:${marks})?@[^\\]]+)\\]`);

  function normalizeClusterEntry(entry: unknown): { citationID: string; formatted: string; noteIndex: number } | null {
    if (!Array.isArray(entry) || entry.length < 3) {
      return null;
    }
    const [a, b, c] = entry as [unknown, unknown, unknown];
    // citeproc-js typically returns [citationID, formatted, noteIndex]
    // but some wrappers/examples use [noteIndex, formatted, citationID].
    if (typeof a === 'string' && typeof b === 'string' && typeof c === 'number') {
      return { citationID: a, formatted: b, noteIndex: c };
    }
    if (typeof a === 'number' && typeof b === 'string' && typeof c === 'string') {
      return { citationID: c, formatted: b, noteIndex: a };
    }
    return null;
  }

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

    // Quick reject: citation must start with '[' at the current parsing position.
    if (src.charCodeAt(pos) !== 0x5B /* [ */) {
      return false;
    }

    // IMPORTANT: only inspect the active inline range; src may contain more than the current segment.
    const piece = src.slice(pos, posMax);
    const match = piece.match(validCitation);

    if (!match) {
      return false;
    }

    // match[1] is the bracket inner content, e.g. '@key' or '-@key'.
    const inner = match[1] ?? "";

    if (inner.slice(0, suppressAuthorMark.length) === suppressAuthorMark) {
      return processReference(state, inner, match[0].length, 'suppress-author');
    }

    if (inner.slice(0, authorOnlyMark.length) === authorOnlyMark) {
      return processReference(state, inner, match[0].length, 'author-only');
    }

    if (inner.slice(0, compositeMark.length) === compositeMark) {
      return processReference(state, inner, match[0].length, 'composite');
    }

    return processReference(state, inner, match[0].length);
  }

  function processReference(state: StateInline, ref: string, consumedLength: number, mode?: string) {
    // IMPORTANT: markdown-it accumulates plain text in `state.pending` and flushes it later.
    // If we push a citation token while pending is non-empty, the citation token may end up
    // *before* that pending text in the token stream, making it look like citations moved.
    if (state.pending) {
      const maybePushPending = (state as unknown as { pushPending?: () => void }).pushPending;
      if (maybePushPending) {
        maybePushPending.call(state);
      } else {
        const text = state.push('text', '', 0);
        text.content = state.pending;
        state.pending = '';
      }
    }

    let infix: string|null = null;
    const currentNoteIndex = state.env.bib.refs.length;
    const citationItems = ref.split(';').map((rawItem) => {
      const item = rawItem.trim();

      const label = item.split('{')[0]?.split('#')[0]?.split('@')[1] ?? "";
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
        noteIndex: currentNoteIndex,
        mode: mode,
        infix: infix
      }
    };

    const [ /* errors */, clusters] = context.citeproc.processCitationCluster(
      citation,
      state.env.bib.precedingCitations,
      []
    );

    // citeproc may return re-rendered strings for *previous* citations.
    // Store them by noteIndex so earlier tokens render the updated strings.
    for (const rawEntry of clusters as unknown[]) {
      const normalized = normalizeClusterEntry(rawEntry);
      if (!normalized) {
        continue;
      }
      const { citationID, formatted, noteIndex } = normalized;
      state.env.bib.precedingCitations[noteIndex] = [citationID, noteIndex];
      state.env.bib.formatted[noteIndex] = formatted;
    }

    const [meta, bibEntries] = context.citeproc.makeBibliography();
    state.env.bib.bibliography = bibEntries.map((html: string, idx: number) => ({
      id: meta.entry_ids[idx],
      html
    }));

    const token = state.push('biblatex_reference', '', 0);
    token.meta = {
      ref: `[${ref}]`,
      // Index into env.bib.formatted by noteIndex so citeproc updates work correctly.
      index: currentNoteIndex,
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
    state.pos += consumedLength;

    return true;
  }

  function createBibliographyTokens(state: StateBlock | StateCore) {
    const entries = state.env.bib?.bibliography ?? [];
    const tokens = [new state.Token('biblatex_bibliography_open', '', 1)];
    for (const entry of entries) {
      const token = new state.Token('biblatex_bibliography_entry', '', 0);
      token.meta = entry;
      tokens.push(token);
    }
    tokens.push(new state.Token('biblatex_bibliography_close', '', -1));
    return tokens;
  }

  function pushBibliographyTokens(state: StateBlock | StateCore, target = state.tokens.length) {
    const tokens = createBibliographyTokens(state);
    state.tokens.splice(target, 0, ...tokens);
  }

  function bibliography(state: StateBlock, startLine: number) {
    const start = (state.bMarks[startLine] ?? 0) + (state.tShift[startLine] ?? 0);

    const foundMark = state.src.slice(start, start + bibliographyMark.length) === bibliographyMark;

    if (!foundMark) {
      return false;
    }

    state.push('biblatex_bibliography_placeholder', '', 0);

    state.line += 1;

    return true;
  }

  function appendBibliography(state: StateCore) {
    pushBibliographyTokens(state);
    return true;
  }

  function bibliographyTail(state: StateCore) {
    if (!state.env.bib?.bibliography?.length) {
      return true;
    }
    const placeholderIndex = state.tokens.findIndex(token => token.type === 'biblatex_bibliography_placeholder');
    if (placeholderIndex >= 0) {
      state.tokens.splice(placeholderIndex, 1, ...createBibliographyTokens(state));
    } else if (!state.tokens.some(token => token.type === 'biblatex_bibliography_open')) {
      appendBibliography(state);
    }
    return true;
  }

  return {
    reference,
    bibliography,
    appendBibliography,
    bibliographyTail,
  };
}
