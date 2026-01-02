import type MarkdownIt from "markdown-it";
import type { StateInline } from "markdown-it/index.js";

// Markdown-It inline plugin to parse phonetic ruby annotations
// Syntax: [base]^(reading) -> <ruby><rb>base</rb><rt>reading</rt></ruby>
export default function Phonetic(md: MarkdownIt) {
	function parsePhonetic(state: StateInline, silent: boolean): boolean {
		const src = state.src;
		let pos = state.pos;

		// Must start with '['
		if (src.charCodeAt(pos) !== 0x5B /* '[' */) return false;

		// Collect one or more [base] segments
		const bases: string[] = [];
		let cursor = pos;
		while (cursor < src.length && src.charCodeAt(cursor) === 0x5B /* '[' */) {
			let i = cursor + 1;
			let labelEnd = -1;
			while (i < src.length) {
				const ch = src.charCodeAt(i);
				if (ch === 0x5D /* ']' */) {
					const backslashes = countBackslashes(src, i - 1);
					if (backslashes % 2 === 0) { // not escaped
						labelEnd = i;
						break;
					}
				}
				i++;
			}
			if (labelEnd < 0) return false;
			const baseRaw = src.slice(cursor + 1, labelEnd);
			bases.push(unescapeInline(baseRaw));
			cursor = labelEnd + 1;
			// allow optional spaces between bases
			while (cursor < src.length && isSpace(src.charCodeAt(cursor))) cursor++;
			// next loop continues only if next char is '['
			if (cursor >= src.length || src.charCodeAt(cursor) !== 0x5B /* '[' */) break;
		}

		if (bases.length === 0) return false;

		// Expect '^'
		if (cursor >= src.length || src.charCodeAt(cursor) !== 0x5E /* '^' */) return false;
		cursor++;
		// allow spaces
		while (cursor < src.length && isSpace(src.charCodeAt(cursor))) cursor++;

		// Collect one or more (reading) segments equal in count to bases
		const readings: string[] = [];
		while (cursor < src.length && src.charCodeAt(cursor) === 0x28 /* '(' */ && readings.length < bases.length) {
			let j = cursor + 1;
			let parenEnd = -1;
			while (j < src.length) {
				const ch = src.charCodeAt(j);
				if (ch === 0x29 /* ')' */) {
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
			while (cursor < src.length && isSpace(src.charCodeAt(cursor))) cursor++;
		}

		if (readings.length !== bases.length) return false;

		if (!silent) {
			const token = state.push("html_inline", "", 0);
			const parts: string[] = [];
			for (let idx = 0; idx < bases.length; idx++) {
        // We do not use <rb> because it is deprecated in HTML5
        // See: https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/rb
				parts.push(`${md.utils.escapeHtml(bases[idx])}<rt>${md.utils.escapeHtml(readings[idx])}</rt>`);
			}
			token.content = `<ruby>${parts.join("")}</ruby>`;
		}

		state.pos = cursor;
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

