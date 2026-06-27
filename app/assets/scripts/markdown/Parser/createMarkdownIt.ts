import MarkdownIt from 'markdown-it';
import MarkdownAttrs from "markdown-it-attrs";
import MarkdownAnchor from "markdown-it-anchor";
import MarkdownFootnote from "@/assets/scripts/markdown/Footnote";
import MarkdownSectionize from "@/assets/scripts/markdown/Sectionize";
import MarkdownAccomodateFigure from "@/assets/scripts/markdown/AccomodateFigure";
import MarkdownContainer from "markdown-it-container";
import * as CustomContainer from '@/assets/scripts/markdown/CustomContainer';
import MarkdownInlineCodeHandler from "../InlineCodeHandler";
import MarkdownBlockQuoteHandler from "../BlockQuoteHandler";
import MathHandler from '@/assets/scripts/markdown/MathHandler';
import ToCGenerator from "@/assets/scripts/markdown/TocGenerator";
// @ts-expect-error external
import MarkdownSub from "markdown-it-sub";
// @ts-expect-error external
import MarkdownSup from "markdown-it-sup";
// @ts-expect-error external
import MarkdownUnderline from "markdown-it-underline";
// @ts-expect-error external
import MarkdownSpan from "@/assets/scripts/markdown/DoubleColonSpan";
// @ts-expect-error external
import MarkdownIns from "markdown-it-ins";
// @ts-expect-error external
import MarkdownBracketedSpans from "markdown-it-bracketed-spans";
import MarkdownBibliography from "@/assets/scripts/markdown/Citations";
// @ts-expect-error external
import { full as MarkdownEmoji } from "markdown-it-emoji";
import SmartTable from "../SmartTable";
import Phonetic from "@/assets/scripts/markdown/Phonetic";
import type { ParserOptions } from "./types";
import type { Token } from "markdown-it/index.js";

const MarkdownContainerPlugin = MarkdownContainer as unknown as Parameters<MarkdownIt["use"]>[0];

type MarkdownAnchorState = {
  tokens: Token[];
};

type MarkdownAnchorPermalink = (slug: string, options: unknown, state: MarkdownAnchorState, index: number) => void;

function isInsideCustomContainer(tokens: Token[], index: number) {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    const token = tokens[i];
    if (!token) {
      continue;
    }
    if (token.type === "container_CustomContainer_open") {
      depth++;
    } else if (token.type === "container_CustomContainer_close") {
      depth = Math.max(0, depth - 1);
    }
  }
  return depth > 0;
}

function createHeadingPermalink() {
  const renderPermalink = MarkdownAnchor.permalink.ariaHidden({
    placement: "after",
    symbol: '§'
  }) as MarkdownAnchorPermalink;
  return (slug: string, options: unknown, state: MarkdownAnchorState, index: number) => {
    if (!isInsideCustomContainer(state.tokens, index)) {
      renderPermalink(slug, options, state, index);
    }
  };
}

function removeAttr(token: Token, name: string) {
  token.attrs = token.attrs?.filter(([attrName]) => attrName !== name) ?? null;
}

function removeContainerHeadingAnchor(token: Token) {
  removeAttr(token, "id");
  removeAttr(token, "tabindex");
}

function createHeadingAnchorCallback() {
  return (token: Token) => {
    if (token.meta?.insideCustomContainer) {
      removeContainerHeadingAnchor(token);
    }
  };
}

function markContainerHeadingTokens(md: MarkdownIt) {
  md.core.ruler.before("anchor", "mark_container_headings", (state) => {
    let depth = 0;
    state.tokens.forEach(token => {
      if (token.type === "container_CustomContainer_open") {
        depth++;
      } else if (token.type === "container_CustomContainer_close") {
        depth = Math.max(0, depth - 1);
      } else if (token.type === "heading_open" && depth > 0) {
        token.meta = { ...(token.meta ?? {}), insideCustomContainer: true };
      }
    });
  });
}

function createMathHandler() {
  return new MathHandler({
    allow_white_space_padding: true,
    inline_delimiters: [['$', '$'], ['\\(', '\\)']],
    block_delimiters: [["$$", "$$"], ['\\[', '\\]']],
    inline_surrounding: ["<span class='math inline'>\n", "</span>\n"],
    block_surrounding: ["<div class='math block'>\n", "</div>\n"]
  });
}

function installCommonPlugins(md: MarkdownIt) {
  return md
    .use((MarkdownSpan)) // ::span:: -> <span>span</span>
    .use((MarkdownBracketedSpans)) // [Foo]{ #Foo } -> Foo
    .use((MarkdownEmoji)) // 表情符号，如 :smile:
    .use((Phonetic)) // 语音注释（ruby）
    .use((MarkdownIns)) // 插入线
    .use((MarkdownSub)) // 下标
    .use((MarkdownSup)) // 上标
    .use((MarkdownUnderline)) // 下划线
    .use((MarkdownInlineCodeHandler)) // 内联代码块
    .use((MarkdownBlockQuoteHandler)) // 引用块
    .use((MarkdownAttrs)) // 自定义属性，如 { #Foo .Bar width="200" }
    ;
}

function installHtmlPlugins(md: MarkdownIt, mathRenderer: MathHandler) {
  installCommonPlugins(md)
    .use((MarkdownFootnote)) // 生成脚注
    .use((MarkdownAnchor), {
      permalink: createHeadingPermalink(),
      callback: createHeadingAnchorCallback()
    }) // 锚点
    .use((ToCGenerator))
    .use(
      MarkdownContainerPlugin,
      "CustomContainer",
      {
        validate: CustomContainer.validate,
        render: CustomContainer.render
      }
    ) // 使用 ::: {} ::: 自定义容器
    .use((MarkdownSectionize), { max_allowed_level: 4 }) // 将标题及其内容纳入 <section> 中
    .use((MarkdownAccomodateFigure)) // 图片增强功能
    .use(mathRenderer.get_markdown_it_plugin());
  markContainerHeadingTokens(md);
}

function installRevealPlugins(md: MarkdownIt, mathRenderer: MathHandler) {
  installCommonPlugins(md)
    .use(
      MarkdownContainerPlugin,
      "CustomContainer",
      {
        validate: CustomContainer.validate,
        render: CustomContainer.render
      }
    ) // 使用 ::: {} ::: 自定义容器
    .use((MarkdownFootnote)) // 生成脚注
    .use((MarkdownSectionize), { max_allowed_level: 3 }) // h1 → title section, h2 → horizontal slides, h3 → vertical slides
    .use((MarkdownAccomodateFigure)) // 图片增强功能
    .use(mathRenderer.get_markdown_it_plugin());
}

export function createMarkdownIt(options: ParserOptions) {
  const md = new MarkdownIt({ linkify: true, typographer: true });
  const mathRenderer = createMathHandler();

  if (options.format === "html") {
    installHtmlPlugins(md, mathRenderer);
  } else if (options.format === "revealjs") {
    installRevealPlugins(md, mathRenderer);
  }

  md.block.ruler.at("table", SmartTable);

  if (options.bibliography) {
    md.use((MarkdownBibliography), {
      csl: options.csl,
      bibliography: options.bibliography,
      locale: options.locale
    });
  }

  return md;
}
