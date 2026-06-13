import type MarkdownIt from "markdown-it";
import type { StateInline } from "markdown-it/index.js";

const LPAREN = 0x28;   // (
const RPAREN = 0x29;   // )
const CARET = 0x5E;    // ^

// Markdown-It inline plugin to parse phonetic ruby annotations
// Syntax: (base)^(reading) -> <ruby>base<rt>reading</rt></ruby>
//
// The rule is anchored on '^' because markdown-it only invokes inline rules at
// "active" characters, and '(' is not one of them. Anchoring on '^' lets us scan
// backward for the (base) segment(s) and forward for the (reading) segment(s).
export default function Phonetic(md: MarkdownIt) {
	function parsePhonetic(state: StateInline, silent: boolean): boolean {
		const src = state.src;
		const pos = state.pos;

		// Must be anchored on '^'
		if (src.charCodeAt(pos) !== CARET) return false;

		// --- Scan backward for one or more (base) segments ---
		// The bases immediately precede '^' (optional spaces allowed between them).
		const bases: string[] = [];
		const baseStarts: number[] = []; // start index of each '(' (in source order)
		let back = pos;
		// skip spaces directly before '^'
		while (back > 0 && isSpace(src.charCodeAt(back - 1))) back--;
		while (back > 0 && src.charCodeAt(back - 1) === RPAREN) {
			// find matching unescaped '(' for this ')'
			const closeIdx = back - 1;
			let openIdx = -1;
			let k = closeIdx - 1;
			while (k >= 0) {
				if (src.charCodeAt(k) === LPAREN) {
					const backslashes = countBackslashes(src, k - 1);
					if (backslashes % 2 === 0) { openIdx = k; break; }
				}
				k--;
			}
			if (openIdx < 0) break;
			// ensure the ')' itself is not escaped
			if (countBackslashes(src, closeIdx - 1) % 2 !== 0) break;
			const baseRaw = src.slice(openIdx + 1, closeIdx);
			bases.unshift(unescapeInline(baseRaw));
			baseStarts.unshift(openIdx);
			back = openIdx;
			// skip spaces between adjacent base segments
			while (back > 0 && isSpace(src.charCodeAt(back - 1))) back--;
		}

		if (bases.length === 0) return false;
		const startPos = baseStarts[0]!;

		// --- Scan forward from '^' for matching (reading) segments ---
		let cursor = pos + 1;
		while (cursor < src.length && isSpace(src.charCodeAt(cursor))) cursor++;

		const readings: string[] = [];
		let readingEnd = cursor; // position just after the last reading's ')'
		while (cursor < src.length && src.charCodeAt(cursor) === LPAREN && readings.length < bases.length) {
			let j = cursor + 1;
			let parenEnd = -1;
			while (j < src.length) {
				const ch = src.charCodeAt(j);
				if (ch === RPAREN) {
					const backslashes = countBackslashes(src, j - 1);
					if (backslashes % 2 === 0) {
						parenEnd = j;
						break;
					}
				}
				j++;
			}
			if (parenEnd < 0) return false;
			const readingRaw = src.slice(cursor + 1, parenEnd);
			readings.push(unescapeInline(readingRaw));
			cursor = parenEnd + 1;
			readingEnd = cursor;
			while (cursor < src.length && isSpace(src.charCodeAt(cursor))) cursor++;
		}

		if (readings.length !== bases.length) return false;

		if (!silent) {
			// Discard any pending text that belongs to the base segment(s):
			// rewind state.pos to the start of the first base and reset pending.
			// (Nothing after the last consumed text boundary has been pushed yet.)
			const parts: string[] = [];
			for (let idx = 0; idx < bases.length; idx++) {
				// We do not use <rb> because it is deprecated in HTML5.
				// See: https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/rb
				parts.push(`${md.utils.escapeHtml(bases[idx]!)}<rt>${md.utils.escapeHtml(readings[idx]!)}</rt>`);
			}
			// Remove the already-accumulated base text from pending.
			const consumedBack = state.pos - startPos;
			if (consumedBack > 0 && state.pending.length >= consumedBack) {
				state.pending = state.pending.slice(0, state.pending.length - consumedBack);
			}
			const token = state.push("html_inline", "", 0);
			token.content = `<ruby>${parts.join("")}</ruby>`;
		}

		state.pos = readingEnd;
		return true;
	}

	md.inline.ruler.before("emphasis", "phonetic", parsePhonetic);
}

function countBackslashes(str: string, idx: number): number {
	let count = 0;
	while (idx >= 0 && str.charCodeAt(idx) === 0x5C /* '\\' */) {
		count++;
		idx--;
	}
	return count;
}

function isSpace(code: number): boolean {
	return code === 0x20 /* space */ || code === 0x0A /* \n */ || code === 0x09 /* \t */;
}

function unescapeInline(str: string): string {
	// Unescape escaped special characters relevant to this syntax
	return str
		.replace(/\\\[/g, "[")
		.replace(/\\\]/g, "]")
		.replace(/\\\(/g, "(")
		.replace(/\\\)/g, ")")
		.replace(/\\\^/g, "^")
		.replace(/\\\\/g, "\\");
}

