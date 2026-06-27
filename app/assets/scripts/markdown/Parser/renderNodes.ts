import type MarkdownIt from "markdown-it";
import type { Token } from "markdown-it/index.js";
import type { MarkdownRenderNode, MarkdownTableRow, MarkdownTabsetItem } from "./types";
import type { RubyTokenMeta } from "../Phonetic";
import { fenceLang, findClosingToken, getImageOnlyParagraphToken, isCustomContainerToken, isVueCodeBlock, rangeHasVueRenderNode, tokenAttrs } from "./utils";

type RenderOptions = {
  titleNumbering?: boolean,
  headingNumbers?: number[]
};

function renderDefault(md: MarkdownIt, tokens: Token[], env: unknown) {
  return md.renderer.render(tokens, md.options, env);
}

function renderInlineDefault(md: MarkdownIt, tokens: Token[], env: unknown, options: RenderOptions = {}) {
  return md.renderer.renderInline(tokens, md.options, env);
}

function renderImageNode(md: MarkdownIt, token: Token, env: unknown, display: "block" | "inline", options: RenderOptions = {}): MarkdownRenderNode {
  const attrs = tokenAttrs(token);
  const caption = token.children?.length ? renderInlineNodes(md, token.children, env, options) : [];
  const alt = token.content;
  attrs.alt = alt;
  return {
    type: "image",
    display,
    attrs,
    caption
  };
}

function renderInlineCodeNode(token: Token): MarkdownRenderNode {
  const attrs = tokenAttrs(token);
  return {
    type: "inline_code",
    code: token.content,
    attrs
  };
}

function renderInlineMathNode(token: Token): MarkdownRenderNode {
  return {
    type: "inline_math",
    formula: token.content,
    attrs: tokenAttrs(token)
  };
}

function renderRubyNode(token: Token): MarkdownRenderNode {
  const meta = token.meta as RubyTokenMeta | null | undefined;
  return {
    type: "ruby",
    items: meta?.items ?? [],
    attrs: tokenAttrs(token)
  };
}

function renderBlockMathNode(token: Token): MarkdownRenderNode {
  return {
    type: "block_math",
    formula: token.content,
    attrs: tokenAttrs(token)
  };
}

function footnoteAnchorName(token: Token, env: unknown) {
  const docId = typeof (env as { docId?: unknown })?.docId === "string" ? `-${(env as { docId: string }).docId}-` : "";
  const meta = token.meta as { id?: number, subId?: number, label?: string } | null | undefined;
  return `${docId}${Number((meta?.id ?? 0) + 1).toString()}`;
}

function renderFootnoteNode(token: Token, env: unknown): MarkdownRenderNode {
  const meta = token.meta as { id?: number, subId?: number, label?: string } | null | undefined;
  const subId = meta?.subId ?? 0;
  const id = footnoteAnchorName(token, env);
  const refId = subId > 0 ? `${id}:${subId}` : id;
  const caption = subId > 0 ? `${Number((meta?.id ?? 0) + 1)}:${subId}` : Number((meta?.id ?? 0) + 1).toString();
  return {
    type: meta?.label ? "footnote_ref" : "footnote_inline",
    id,
    refId,
    caption
  };
}

function renderFootnoteItemAttrs(token: Token, env: unknown): { id: string, attrs: Record<string, string> } {
  const meta = token.meta as { id?: number, subId?: number, label?: string } | null | undefined;
  const id = footnoteAnchorName(token, env);
  const attrs = tokenAttrs(token);
  attrs.id = `fn${id}`;
  attrs.class = attrs.class ? `${attrs.class} footnote-item` : "footnote-item";
  return { id, attrs };
}

function renderBibliographyItemNode(token: Token): MarkdownRenderNode {
  const meta = token.meta as { id?: string, html?: string } | null | undefined;
  return {
    type: "bibliography_item",
    id: meta?.id ?? "",
    html: meta?.html ?? ""
  };
}

function renderTableNode(md: MarkdownIt, tokens: Token[], env: unknown, openIndex: number): { node: MarkdownRenderNode, closeIndex: number } {
  const closeIndex = findClosingToken(tokens, openIndex);
  const rows: MarkdownTableRow[] = [];
  let rowIndex = openIndex + 1;

  while (rowIndex < closeIndex) {
    const rowToken = tokens[rowIndex];
    if (!rowToken || rowToken.type !== "tr_open") {
      rowIndex++;
      continue;
    }

    const rowCloseIndex = findClosingToken(tokens, rowIndex);
    const row: MarkdownTableRow = {
      attrs: tokenAttrs(rowToken),
      cells: []
    };
    let cellIndex = rowIndex + 1;

    while (cellIndex < rowCloseIndex) {
      const cellToken = tokens[cellIndex];
      if (!cellToken || (cellToken.type !== "th_open" && cellToken.type !== "td_open")) {
        cellIndex++;
        continue;
      }

      const cellCloseIndex = findClosingToken(tokens, cellIndex);
      row.cells.push({
        attrs: tokenAttrs(cellToken),
        children: renderNodes(md, tokens, env, cellIndex + 1, cellCloseIndex)
      });
      cellIndex = cellCloseIndex + 1;
    }

    rows.push(row);
    rowIndex = rowCloseIndex + 1;
  }

  return {
    node: {
      type: "table",
      attrs: tokenAttrs(tokens[openIndex]!),
      rows
    },
    closeIndex
  };
}

function classList(attrs: Record<string, string>) {
  return new Set((attrs.class ?? "").split(/\s+/g).filter(Boolean));
}

function removeClass(attrs: Record<string, string>, className: string) {
  const classes = (attrs.class ?? "").split(/\s+/g).filter(name => name && name !== className);
  if (classes.length > 0) {
    attrs.class = classes.join(" ");
  } else {
    delete attrs.class;
  }
}

function isPanelTabsetToken(token: Token) {
  return classList(tokenAttrs(token)).has("panel-tabset");
}

function headingLevel(token: Token) {
  return token.tag.startsWith("h") ? Number.parseInt(token.tag.slice(1), 10) : Number.NaN;
}

function renderHeadingLabelHtml(md: MarkdownIt, tokens: Token[], env: unknown, openIndex: number, closeIndex: number) {
  const inlineToken = tokens.slice(openIndex + 1, closeIndex).find(token => token.type === "inline");
  return inlineToken?.children ? renderInlineDefault(md, inlineToken.children, env) : renderDefault(md, tokens.slice(openIndex + 1, closeIndex), env);
}

function renderTabsetNode(md: MarkdownIt, tokens: Token[], env: unknown, openIndex: number): { node: MarkdownRenderNode, closeIndex: number } {
  const closeIndex = findClosingToken(tokens, openIndex);
  const attrs = tokenAttrs(tokens[openIndex]!);
  const items: MarkdownTabsetItem[] = [];
  let tabHeadingLevel: number | null = null;
  let tabStartIndex = openIndex + 1;
  let index = openIndex + 1;

  function pushTab(headingOpenIndex: number, nextHeadingOpenIndex: number) {
    const headingCloseIndex = findClosingToken(tokens, headingOpenIndex);
    const headingAttrs = tokenAttrs(tokens[headingOpenIndex]!);
    const active = classList(headingAttrs).has("active");
    removeClass(headingAttrs, "active");
    delete headingAttrs.id;
    items.push({
      attrs: headingAttrs,
      label: renderNodes(md, tokens, env, headingOpenIndex + 1, headingCloseIndex),
      labelHtml: renderHeadingLabelHtml(md, tokens, env, headingOpenIndex, headingCloseIndex),
      children: renderNodes(md, tokens, env, headingCloseIndex + 1, nextHeadingOpenIndex),
      active
    });
  }

  while (index < closeIndex) {
    const token = tokens[index];
    if (!token) {
      index++;
      continue;
    }
    if (token.type === "heading_open") {
      const currentLevel = headingLevel(token);
      if (tabHeadingLevel === null) {
        tabHeadingLevel = currentLevel;
        tabStartIndex = index;
      } else if (currentLevel === tabHeadingLevel) {
        pushTab(tabStartIndex, index);
        tabStartIndex = index;
      }
      index = findClosingToken(tokens, index) + 1;
      continue;
    }
    index++;
  }

  if (tabHeadingLevel !== null) {
    pushTab(tabStartIndex, closeIndex);
  } else {
    items.push({
      attrs: {},
      label: [{ type: "html", html: "Tab 1" }],
      labelHtml: "Tab 1",
      children: renderNodes(md, tokens, env, openIndex + 1, closeIndex),
      active: true
    });
  }

  return {
    node: {
      type: "tabset",
      attrs,
      items
    },
    closeIndex
  };
}

function renderInlineNodes(md: MarkdownIt, tokens: Token[], env: unknown, options: RenderOptions = {}): MarkdownRenderNode[] {
  const nodes: MarkdownRenderNode[] = [];
  let htmlTokens: Token[] = [];
  let nestingDepth = 0;

  function flushHtml() {
    if (htmlTokens.length === 0) {
      return;
    }
    nodes.push({
      type: "html",
      html: renderInlineDefault(md, htmlTokens, env, options)
    });
    htmlTokens = [];
  }

  tokens.forEach(token => {
    if (token.type === "image" && nestingDepth === 0) {
      flushHtml();
      nodes.push(renderImageNode(md, token, env, "inline", options));
      return;
    }
    if (token.type === "code_inline" && nestingDepth === 0) {
      flushHtml();
      nodes.push(renderInlineCodeNode(token));
      return;
    }
    if (token.type === "math_inline" && nestingDepth === 0) {
      flushHtml();
      nodes.push(renderInlineMathNode(token));
      return;
    }
    if (token.type === "ruby" && nestingDepth === 0) {
      flushHtml();
      nodes.push(renderRubyNode(token));
      return;
    }
    if (token.type === "footnote_ref" && nestingDepth === 0) {
      flushHtml();
      nodes.push(renderFootnoteNode(token, env));
      return;
    }
    htmlTokens.push(token);
    nestingDepth += token.nesting;
  });
  flushHtml();

  return nodes;
}

export function renderNodes(
  md: MarkdownIt,
  tokens: Token[],
  env: unknown,
  start = 0,
  end = tokens.length,
  options: RenderOptions = {}
): MarkdownRenderNode[] {
  const nodes: MarkdownRenderNode[] = [];
  let index = start;

  while (index < end) {
    const token = tokens[index];
    if (!token) {
      index++;
      continue;
    }

    if (isVueCodeBlock(md, token)) {
      const attrs = tokenAttrs(token);
      nodes.push({
        type: "code_block",
        code: token.content,
        lang: fenceLang(md, token),
        attrs
      });
      index++;
      continue;
    }

    if (token.type === "math_block") {
      nodes.push(renderBlockMathNode(token));
      index++;
      continue;
    }

    if (token.type === "table_open") {
      const { node, closeIndex } = renderTableNode(md, tokens, env, index);
      nodes.push(node);
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "paragraph_open") {
      const closeIndex = findClosingToken(tokens, index);
      const imageToken = getImageOnlyParagraphToken(tokens, index, closeIndex);
      if (imageToken) {
        nodes.push(renderImageNode(md, imageToken, env, "block", options));
        index = closeIndex + 1;
        continue;
      }
      nodes.push({
        type: "paragraph",
        attrs: tokenAttrs(token),
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options),
        unwrap: false
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "heading_open") {
      const closeIndex = findClosingToken(tokens, index);
      const level = headingLevel(token);
      let number: string | undefined;

      if (options.titleNumbering && level >= 2 && level <= 6) {
        const headingNumbers = options.headingNumbers ?? [0, 0, 0, 0, 0];
        options.headingNumbers = headingNumbers;
        const numberLevel = level - 2;
        headingNumbers[numberLevel] = (headingNumbers[numberLevel] ?? 0) + 1;
        for (let i = numberLevel + 1; i < headingNumbers.length; i++) {
          headingNumbers[i] = 0;
        }
        number = headingNumbers.slice(0, numberLevel + 1).filter(n => n > 0).join(".");
      }

      nodes.push({
        type: "heading",
        tag: token.tag,
        attrs: tokenAttrs(token),
        number,
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "inline") {
      nodes.push(...renderInlineNodes(md, token.children ?? [], env, options));
      index++;
      continue;
    }

    if (token.type === "blockquote_open") {
        const closeIndex = findClosingToken(tokens, index);
        nodes.push({
          type: "container",
          attrs: { ...tokenAttrs(token), is: "blockquote" },
          children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
        });
        index = closeIndex + 1;
        continue;
    }

    if (token.type === "footnote_block_open") {
      const closeIndex = findClosingToken(tokens, index);
      nodes.push({
        type: "footnote_list",
        attrs: { ...tokenAttrs(token), class: "footnote-list" },
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "footnote_open") {
      const closeIndex = findClosingToken(tokens, index);
      const { id, attrs } = renderFootnoteItemAttrs(token, env);
      nodes.push({
        type: "footnote_item",
        id,
        attrs,
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "biblatex_bibliography_open") {
      const closeIndex = findClosingToken(tokens, index);
      nodes.push({
        type: "bibliography",
        attrs: tokenAttrs(token),
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "biblatex_bibliography_entry") {
      nodes.push(renderBibliographyItemNode(token));
      index++;
      continue;
    }

    if (isCustomContainerToken(token)) {
      const closeIndex = findClosingToken(tokens, index);
      if (isPanelTabsetToken(token)) {
        const { node } = renderTabsetNode(md, tokens, env, index);
        nodes.push(node);
        index = closeIndex + 1;
        continue;
      }
      nodes.push({
        type: "container",
        attrs: tokenAttrs(token),
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.type === "ordered_list_open" || token.type === "bullet_list_open") {
      const closeIndex = findClosingToken(tokens, index);
      nodes.push({
        type: token.type === "ordered_list_open" ? "ordered_list" : "unordered_list",
        attrs: tokenAttrs(token),
        children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
      });
      index = closeIndex + 1;
      continue;
    }

    if (token.nesting === 1 && token.tag) {
      const closeIndex = findClosingToken(tokens, index);
      if (closeIndex > index && rangeHasVueRenderNode(md, tokens, index + 1, closeIndex)) {
        nodes.push({
          type: "element",
          tag: token.tag,
          attrs: tokenAttrs(token),
          children: renderNodes(md, tokens, env, index + 1, closeIndex, options)
        });
        index = closeIndex + 1;
        continue;
      }
      nodes.push({
        type: "html",
        html: renderDefault(md, tokens.slice(index, closeIndex + 1), env)
      });
      index = closeIndex + 1;
      continue;
    }

    nodes.push({
      type: "html",
      html: renderDefault(md, [token], env)
    });
    index++;
  }

  return nodes;
}
