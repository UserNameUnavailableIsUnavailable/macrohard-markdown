import type MarkdownIt from "markdown-it";
import type { Token } from "markdown-it/index.js";
import type { TableOfContents, TableOfContentsItem } from "./types";

export function tokenAttrs(token: Token): Record<string, string> {
  const attrs: Record<string, string> = {};
  token.attrs?.forEach(([name, value]) => {
    attrs[name] = value;
  });
  return attrs;
}

export function fenceLang(md: MarkdownIt, token: Token): string {
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : "";
  return info ? info.split(/\s+/g)[0] ?? "plain" : "plain";
}

export function isVueCodeBlock(md: MarkdownIt, token: Token): boolean {
  if (token.type !== "fence") {
    return false;
  }
  const hasMermaidAttr = token.attrs?.some(([name]) => name.toLowerCase() === "mermaid") ?? false;
  if (hasMermaidAttr) {
    return true;
  }
  const lang = fenceLang(md, token).toLowerCase();
  if (lang === "mermaid") {
    return false;
  }
  return true;
}

export function isVueInlineToken(token: Token): boolean {
  return token.type === "image"
    || token.type === "code_inline"
    || token.type === "math_inline"
    || token.type === "ruby"
    || token.type === "footnote_ref";
}

export function tokenHasVueRenderNode(md: MarkdownIt, token: Token): boolean {
  if (isVueCodeBlock(md, token)
    || token.type === "paragraph_open"
    || token.type === "math_block"
    || token.type === "table_open"
    || token.type === "ordered_list_open"
    || token.type === "bullet_list_open"
    || token.type === "footnote_block_open"
    || token.type === "footnote_open"
    || token.type === "biblatex_bibliography_open"
    || token.type === "biblatex_bibliography_entry"
  ) {
    return true;
  }
  if (token.type === "inline") {
    return token.children?.some(isVueInlineToken) ?? false;
  }
  return false;
}

export function isCustomContainerToken(token: Token): boolean {
  return token.nesting === 1
    && token.type === "container_CustomContainer_open"
    && token.tag === "div";
}

export function rangeHasVueRenderNode(md: MarkdownIt, tokens: Token[], start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    const token = tokens[i];
    if (token && tokenHasVueRenderNode(md, token)) {
      return true;
    }
  }
  return false;
}

export function isImageOnlyParagraph(tokens: Token[], openIndex: number, closeIndex: number): boolean {
  if (tokens[openIndex]?.type !== "paragraph_open" || tokens[closeIndex]?.type !== "paragraph_close") {
    return false;
  }
  const contentTokens = tokens.slice(openIndex + 1, closeIndex).filter(token => token.type !== "text" || token.content.trim());
  if (contentTokens.length !== 1) {
    return false;
  }
  const inlineToken = contentTokens[0];
  return inlineToken?.type === "inline"
    && inlineToken.children?.length === 1
    && inlineToken.children[0]?.type === "image";
}

export function getImageOnlyParagraphToken(tokens: Token[], openIndex: number, closeIndex: number): Token | null {
  if (!isImageOnlyParagraph(tokens, openIndex, closeIndex)) {
    return null;
  }
  const inlineToken = tokens.slice(openIndex + 1, closeIndex).find(token => token.type === "inline");
  return inlineToken?.children?.[0] ?? null;
}

export function findClosingToken(tokens: Token[], openIndex: number): number {
  const open = tokens[openIndex];
  if (!open) {
    return openIndex;
  }
  let depth = 0;
  for (let i = openIndex; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) {
      continue;
    }
    if (token.type === open.type) {
      depth += token.nesting;
    } else if (token.tag === open.tag) {
      depth += token.nesting;
    }
    if (depth === 0) {
      return i;
    }
  }
  return openIndex;
}

export function buildTableOfContents(flatToc: Array<{level: number, html: string, href: string}>): TableOfContents {
  const runtimeStack = new Array<TableOfContentsItem>();
  const toc = new Array<TableOfContentsItem>();

  for (let i = 0; i < flatToc.length; i++) {
    const tocItem = flatToc[i]!;
    const node = {
      level: tocItem.level,
      html: tocItem.html,
      href: tocItem.href,
      items: new Array<TableOfContentsItem>()
    };
    let parent: TableOfContentsItem | undefined;

    while (runtimeStack.length > 0) {
      const top = runtimeStack[runtimeStack.length - 1]!;
      if (node.level <= top.level) {
        runtimeStack.length--;
      } else {
        parent = top;
        break;
      }
    }

    if (parent) {
      parent.items.push(node);
    } else {
      toc.push(node);
    }
    runtimeStack.push(node);
  }

  return toc;
}
