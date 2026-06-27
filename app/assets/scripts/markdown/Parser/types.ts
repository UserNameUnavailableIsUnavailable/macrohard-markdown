export type ParserOptions = {
  format: "html" | "revealjs",
  bibliography?: string | null,
  csl?: string | null,
  locale?: string | null,
  ["title-numbering"]?: boolean | null
};

export type ParseEnv = {
  toc: Array<{level: number, html: string, href: string}>,
  bib?: Record<string, any>,
  docId?: string
};

export type TableOfContentsItem = {
  level: number,
  html: string,
  href: string,
  items: TableOfContentsItem[]
};

export type TableOfContents = TableOfContentsItem[];

export type MarkdownTableCell = {
  attrs: Record<string, string>,
  children: MarkdownRenderNode[]
};

export type MarkdownTableRow = {
  attrs: Record<string, string>,
  cells: MarkdownTableCell[]
};

export type MarkdownTabsetItem = {
  attrs: Record<string, string>,
  label: MarkdownRenderNode[],
  labelHtml: string,
  children: MarkdownRenderNode[],
  active: boolean
};

export type MarkdownRubyItem = {
  base: string,
  reading: string
};

export type MarkdownRenderNode =
  | { type: "html", html: string }
  | { type: "ruby", items: MarkdownRubyItem[], attrs: Record<string, string> }
  | { type: "image", display: "block" | "inline", attrs: Record<string, string>, caption: MarkdownRenderNode[] }
  | { type: "inline_code", code: string, attrs: Record<string, string> }
  | { type: "inline_math", formula: string, attrs: Record<string, string> }
  | { type: "block_math", formula: string, attrs: Record<string, string> }
  | { type: "heading", tag: string, attrs: Record<string, string>, number?: string, children: MarkdownRenderNode[] }
  | { type: "paragraph", attrs: Record<string, string>, children: MarkdownRenderNode[], unwrap: boolean }
  | { type: "container", attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "tabset", attrs: Record<string, string>, items: MarkdownTabsetItem[] }
  | { type: "ordered_list", attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "unordered_list", attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "table", attrs: Record<string, string>, rows: MarkdownTableRow[] }
  | { type: "footnote_ref", id: string, refId: string, caption: string }
  | { type: "footnote_inline", id: string, refId: string, caption: string }
  | { type: "footnote_list", attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "footnote_item", id: string, attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "bibliography", attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "bibliography_item", id: string, html: string }
  | { type: "element", tag: string, attrs: Record<string, string>, children: MarkdownRenderNode[] }
  | { type: "code_block", code: string, lang: string, attrs: Record<string, string> };

export type FootnoteRenderNode = Extract<MarkdownRenderNode, { type: "footnote_item" }>;
export type ReferenceRenderNode = Extract<MarkdownRenderNode, { type: "bibliography_item" }>;

export type ParseResult = {
  content: string,
  contentNodes: MarkdownRenderNode[],
  toc: TableOfContents,
  footnotes: FootnoteRenderNode[],
  references: ReferenceRenderNode[]
};
