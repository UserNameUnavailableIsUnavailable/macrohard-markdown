import type MarkdownIt from "markdown-it";
import type { Token, Options, Renderer } from "markdown-it/index.js";

export default function (md: MarkdownIt) {
    md.renderer.rules.image = (tokens: Token[], idx: number, options: Options, env: unknown, self: Renderer) => {
        const token = tokens[idx];
        const alt = token.content;
        if (!alt.trim()) { // 如果没有提供 alt，则不使用 figure 包裹
          const attr_list = new Array<string>();
          token.attrs?.forEach(e => {
            attr_list.push(`${e[0]}="${e[1]}"`);
          });
          return `<img ${attr_list.join(' ')} data-viewable />\n`;
        }
        // 渲染 token 的子元素用 renderInline
        // bug fix: footnotes 插件加载后会导致脚注列表被渲染多次，在 env 中用空的 footnotes 属性避免该问题
        const caption_html = md.renderInline(token.content || '', { footnotes: null });
        // HTML 格式的字符串不能直接存入 <img> 的 alt 属性，否则标签将会被截断！
        // 这里创建一个新的 HTML 标签，将 HTML 字符串传给 innerHTML。
        // 然后，通过 textContent 获取到转义后的文本，即可安全地存放到 alt 属性中。
        const p = document.createElement('p');
        p.innerHTML = caption_html.replace(/\n/g, ''); // 原始标签内可能包含换行，故先替换之，否则写进 alt 属性的内容也会包含换行
        const figAttrDict: Record<string, string> = {};
        const imgAttrDict: Record<string, string> = {};
        const FIG_IGNORE_PROPERTIES = ["id", "alt", "src"]; // figure 从 img 继承属性时忽略的属性
        token.attrs?.forEach(e => {
          imgAttrDict[e[0]] = e[1];
          console.log(e);
          if (!FIG_IGNORE_PROPERTIES.includes(e[0])) {
            figAttrDict[e[0]] = e[1];
          }
        });
        imgAttrDict['alt'] = p.textContent || '';
        const figAttrList: string[] = Object.entries(figAttrDict).map(([k, v]) => `${k}="${v}"`);
        const imgAttrList: string[] = Object.entries(imgAttrDict).map(([k, v]) => `${k}="${v}"`);
        const ret = `<figure ${figAttrList.join(' ')}>\n<img ${imgAttrList.join(' ')} data-viewable />\n<figcaption>${caption_html}</figcaption>\n</figure>`;
        return ret;
    };
}
