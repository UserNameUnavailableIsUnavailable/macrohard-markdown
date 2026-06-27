import type MarkdownIt from "markdown-it";
import type { StateInline } from "markdown-it/index.js";

const COLON = 0x3A; // :
const BACKSLASH = 0x5C; // \\

export default function DoubleColonSpan(md: MarkdownIt) {
  function parseDoubleColonSpan(state: StateInline, silent: boolean): boolean {
    const src = state.src;
    const start = state.pos;

    // Require opening ::
    if (src.charCodeAt(start) !== COLON || src.charCodeAt(start + 1) !== COLON) {
      return false;
    }

    let cursor = start + 2;
    let close = -1;

    while (cursor < state.posMax - 1) {
      if (src.charCodeAt(cursor) === COLON && src.charCodeAt(cursor + 1) === COLON) {
        // Ignore escaped closing marker like \::
        let backslashes = 0;
        let i = cursor - 1;
        while (i >= 0 && src.charCodeAt(i) === BACKSLASH) {
          backslashes++;
          i--;
        }
        if (backslashes % 2 === 0) {
          close = cursor;
          break;
        }
      }
      cursor++;
    }

    if (close <= start + 2) {
      return false;
    }

    if (!silent) {
      const max = state.posMax;
      state.pos = start + 2;
      state.posMax = close;

      state.push("span_open", "span", 1);
      state.md.inline.tokenize(state);
      state.push("span_close", "span", -1);

      state.posMax = max;
    }

    state.pos = close + 2;
    return true;
  }

  md.inline.ruler.before("emphasis", "double_colon_span", parseDoubleColonSpan);
}
