import type MarkdownIt from "markdown-it";
import { createMarkdownIt } from "./createMarkdownIt";
import { renderNodes } from "./renderNodes";
import { buildTableOfContents } from "./utils";
import type { FootnoteRenderNode, MarkdownRenderNode, ParseEnv, ParseResult, ParserOptions, ReferenceRenderNode } from "./types";
export type { FootnoteRenderNode, MarkdownRenderNode, MarkdownRubyItem, MarkdownTableCell, MarkdownTableRow, MarkdownTabsetItem, ParseEnv, ParseResult, ParserOptions, ReferenceRenderNode, TableOfContents, TableOfContentsItem } from "./types";

function childNodes(node: MarkdownRenderNode): MarkdownRenderNode[] {
  return "children" in node ? node.children : [];
}

function collectFootnotes(nodes: MarkdownRenderNode[]): FootnoteRenderNode[] {
  return nodes.flatMap(node => {
    const current = node.type === "footnote_list"
      ? node.children.filter(child => child.type === "footnote_item")
      : [];
    return [...current, ...collectFootnotes(childNodes(node))];
  });
}

function collectReferences(nodes: MarkdownRenderNode[]): ReferenceRenderNode[] {
  return nodes.flatMap(node => {
    const current = node.type === "bibliography"
      ? node.children.filter(child => child.type === "bibliography_item")
      : [];
    return [...current, ...collectReferences(childNodes(node))];
  });
}

export class Parser {
  private parser_: MarkdownIt;
  private options_: ParserOptions;

  public constructor(options: ParserOptions) {
    this.options_ = options;
    this.parser_ = createMarkdownIt(options);
  }

  public parse(blob: string): ParseResult {
    const env: ParseEnv = {
      toc: []
    };
    const tokens = this.parser_.parse(blob, env);
    const contentNodes = renderNodes(this.parser_, tokens, env, 0, tokens.length, {
      titleNumbering: Boolean(this.options_["title-numbering"])
    });
    const content = this.parser_.renderer.render(tokens, this.parser_.options, {
      toc: [],
      bib: env.bib,
      docId: env.docId
    });
    return {
      content,
      contentNodes,
      toc: buildTableOfContents(env.toc),
      footnotes: collectFootnotes(contentNodes),
      references: collectReferences(contentNodes)
    };
  }
}

export const DefaultHTMLParser = new Parser({format: "html" });
export const DefaultRevealJSParser = new Parser({ format: "revealjs" });
