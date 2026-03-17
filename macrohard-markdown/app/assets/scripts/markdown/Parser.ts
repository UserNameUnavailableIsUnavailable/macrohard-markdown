import MarkdownIt from 'markdown-it';
import MarkdownAttrs from "markdown-it-attrs"
import MarkdownAnchor from "markdown-it-anchor";
import MarkdownFootnote from "@/assets/scripts/markdown/Footnote";
import MarkdownSectionize from "@/assets/scripts/markdown/Sectionize";
import MarkdownAccomodateFigure from "@/assets/scripts/markdown/AccomodateFigure";
import MarkdownContainer from "markdown-it-container";
import MarkdownGridtables from "markdown-it-gridtables";
import * as CustomContainer from '@/assets/scripts/markdown/CustomContainer';
import MarkdownInlineCodeHandler from "./InlineCodeHandler";
import MarkdownBlockQuoteHandler from "./BlockQuoteHandler";
import MathHandler from '@/assets/scripts/markdown/MathHandler';
import ToCGenerator from "@/assets/scripts/markdown/TocGenerator";
// @ts-expect-error external
import MarkdownSub from "markdown-it-sub";
// @ts-expect-error external
import MarkdownSup from "markdown-it-sup";
// @ts-expect-error external
import MarkdownUnderline from "markdown-it-underline";
// @ts-expect-error external
import MarkdownBracketedSpans from "markdown-it-bracketed-spans";
import MarkdownBibliography from "@/assets/scripts/markdown/Citations";
import SmartTable from "./SmartTable";
import type { SidebarItem } from "./Sidebar";
import Phonetic from "@/assets/scripts/markdown/Phonetic";

// Helper to handle ESM default exports for markdown-it plugins
function safePlugin(plugin: any) {
  if (plugin && typeof plugin !== 'function' && 'default' in plugin) {
    return plugin.default;
  }
  return plugin;
}

export class ParseResult {
  main_content: string = "";
  sidebar_content: SidebarItem[] = [];
  footer_content: string = "";
};

export type TableOfContentsItem = {
  level: number,
  html: string,
  href: string
  children: TableOfContentsItem[]
};

export type TableOfContents = TableOfContentsItem[];

export class Parser {
  private parser_: MarkdownIt;
  private content_: string = "";
  private toc_: TableOfContents = [];
  private bibliography_: Array<{id: string, html: string}> = [];
  private footnote_list_: Array<{id: string, html: string}> = [];

  public constructor(options: {
    format: "html" | "revealjs",
    bibliography?: string | null,
    csl?: string | null,
    locale?: string | null
  }) {
    this.parser_ = new MarkdownIt({ linkify: true, typographer: true });
    // 保护数学公式
    const math_renderer = new MathHandler({
      allow_white_space_padding: true,
      inline_delimiters: [['$', '$'], ['\\(', '\\)']],
      block_delimiters: [["$$", "$$"], ['\\[', '\\]']],
      inline_surrounding: ["<span class='math inline'>\n", "</span>\n"],
      block_surrounding: ["<div class='math block'>\n", "</div>\n"]
    });
    if (options.format === "html") {
      this.parser_
        .use(safePlugin(MarkdownAttrs)) // 自定义属性，如 { #Foo .Bar width="200" }
        .use(safePlugin(MarkdownBracketedSpans)) // [Foo]{ #Foo } -> Foo
        .use(safePlugin(Phonetic)) // 语音注释（ruby）
        .use(safePlugin(MarkdownSub)) // 下标
        .use(safePlugin(MarkdownSup)) // 上标
        .use(safePlugin(MarkdownUnderline)) // 下划线
        .use(safePlugin(MarkdownInlineCodeHandler)) // 内联代码块
        .use(safePlugin(MarkdownBlockQuoteHandler)) // 引用块
        .use(safePlugin(MarkdownFootnote)) // 生成脚注
        .use(safePlugin(MarkdownAnchor), {
          permalink: MarkdownAnchor.permalink.ariaHidden({
            placement: "after",
            symbol: '§'
          })
        }) // 锚点
        .use(safePlugin(MarkdownGridtables)) // 支持 gridtables 表格
        .use(safePlugin(ToCGenerator))
        .use(
          safePlugin(MarkdownContainer),
          "CustomContainer",
          {
            validate: CustomContainer.validate,
            render: CustomContainer.render
          }
        ) // 使用 ::: {} ::: 自定义容器
        .use(safePlugin(MarkdownSectionize), { max_allowed_level: 4 }) // 将标题及其内容纳入 <section> 中
        .use(safePlugin(MarkdownAccomodateFigure)) // 图片增强功能
        .use(math_renderer.get_markdown_it_plugin());
      this.parser_.block.ruler.at("table", SmartTable);
    } else if (options.format === "revealjs") {
      this.parser_
        .use(safePlugin(MarkdownAttrs)) // 自定义属性，如 { #Foo .Bar width="200" }
        .use(safePlugin(MarkdownBracketedSpans)) // [Foo]{ #Foo } -> Foo
        .use(safePlugin(Phonetic)) // 语音注释（ruby）
        .use(safePlugin(MarkdownSub)) // 下标
        .use(safePlugin(MarkdownSup)) // 上标
        .use(safePlugin(MarkdownUnderline)) // 下划线
        .use(safePlugin(MarkdownInlineCodeHandler)) // 内联代码块
        .use(safePlugin(MarkdownBlockQuoteHandler)) // 引用块
        .use(
          safePlugin(MarkdownContainer),
          "CustomContainer",
          {
            validate: CustomContainer.validate,
            render: CustomContainer.render
          }
        ) // 使用 ::: {} ::: 自定义容器
        .use(safePlugin(MarkdownFootnote)) // 生成脚注
        .use(safePlugin(MarkdownSectionize), { max_allowed_level: 3 }) // h1 → title section, h2 → horizontal slides, h3 → vertical slides
        .use(safePlugin(MarkdownAccomodateFigure)) // 图片增强功能
        .use(math_renderer.get_markdown_it_plugin());
      this.parser_.block.ruler.at("table", SmartTable);
    }
    if (options.bibliography) {
      this.parser_.use(safePlugin(MarkdownBibliography), {
        csl: options.csl,
        bibliography: options.bibliography,
        locale: options.locale
      });
    }
  }

  public parse(blob: string) {
    const env = {
      toc: new Array<{level: number, html: string, href: string}>(),
      references: []
    };
    this.content_ = this.parser_.render(blob, env);
    const runtime_stack = new Array<TableOfContentsItem>();
    const toc = new Array<TableOfContentsItem>();

    for (let i = 0; i < env.toc.length; i++) {
      const node = {
        level: env.toc[i].level,
        html: env.toc[i].html,
        href: env.toc[i].href,
        children: new Array<TableOfContentsItem>()
      };
      let parent: TableOfContentsItem | undefined;
      // 回溯，找到级别更高的标题
      while (runtime_stack.length > 0) {
        const top = runtime_stack[runtime_stack.length - 1]; // 取栈顶元素
        if (node.level <= top.level) { // 栈顶元素级别相同或更低
          runtime_stack.length--; // 弹出栈顶节点元素
        } else { // 栈顶节点元素级别更高，选作父节点
          parent = top;
          break;
        }
      }
      if (parent) { // 找到父节点，作为父节点的孩子
        parent.children.push(node);
      } else { // 未找到父节点，直接添加到 toc
        toc.push(node);
      }
      runtime_stack.push(node); // 当前节点作为最近处理过的节点，入栈
    }
    this.toc_ = toc;
    this.bibliography_ = env.references;
    // const dom = dom_parser.parseFromString(this.content_, "text/html");
    // const footnoteList = dom.body.querySelector(".footnotes-list");
    // this.footnote_list_ = footnoteList ? Array.from(footnoteList.children).map(child => ({
    //   id: child.id.replace("fn", ""),
    //   html: child.innerHTML
    // })) : [];
    // footnoteList?.remove();
    // this.content_ = dom.body.innerHTML;
  }

  // 获取渲染后的 HTML
  public get content() { return this.content_ }
  // 获取文章目录
  public get toc() {
    return this.toc_;
  }
  // 获取参考文献
  public get bibliography() {
    return this.bibliography_;
  }
  // // 获取脚注列表
  // public get footnote_list() {
  //   return this.footnote_list_;
  // }
}

export const DefaultHTMLParser = new Parser({format: "html" });
export const DefaultRevealJSParser = new Parser({ format: "revealjs" });
