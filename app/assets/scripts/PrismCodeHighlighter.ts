declare global {
    interface Window {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Prism: any;
    }
}

const Themes: Record<string, string> = {
    "prism-default": "themes/prism.min.css",
    "prism-coy": "themes/prism-coy.min.css",
    "prism-dark": "themes/prism-dark.min.css",
    "prism-funky": "themes/prism-funky.min.css",
    "prism-okaidia": "themes/prism-okaidia.min.css",
    "prism-solarizedlight": "themes/prism-solarizedlight.min.css",
    "prism-tomorrow": "themes/prism-tomorrow.min.css",
    "prism-twilight": "themes/prism-twilight.min.css",
};

const coreScript = "components/prism-core.min.js"; // must be loaded before other plugins
const otherScripts = [
    "plugins/toolbar/prism-toolbar.min.js",
    "plugins/copy-to-clipboard/prism-copy-to-clipboard.min.js",
    "plugins/show-language/prism-show-language.min.js",
    "plugins/line-numbers/prism-line-numbers.min.js",
    "plugins/line-highlight/prism-line-highlight.min.js",
    "plugins/autoloader/prism-autoloader.min.js",
    "plugins/inline-color/prism-inline-color.min.js",
];
const stylesheets = [
    "plugins/toolbar/prism-toolbar.min.css",
    "plugins/line-numbers/prism-line-numbers.min.css",
    "plugins/line-highlight/prism-line-highlight.min.css",
    "plugins/inline-color/prism-inline-color.min.css",
];

export default class CodeHighlighter {
    private cdnBase_: string;
    private promises_: Promise<void>[] = [];
    private themeElement_: HTMLLinkElement;
    private theme_: string;
    constructor(options: { cdnBase: string; theme?: string }) {
        this.cdnBase_ = options.cdnBase.endsWith("/") ? options.cdnBase : options.cdnBase + "/";
        this.cdnBase_ = `${this.cdnBase_}prismjs/`;
        const theme = options.theme || "prism-default";
        if (!(theme in Themes)) {
            throw new Error(`Unknown theme: ${theme}`);
        }
        this.theme_ = theme;
        const corePromise = new Promise<void>((resolve, reject) => {
            const scriptEl = document.createElement("script");
            scriptEl.src = `${this.cdnBase_}${coreScript}`;
            scriptEl.async = true;
            scriptEl.setAttribute("data-manual", ""); // prevent Prism from auto-highlighting before we're ready
            scriptEl.onload = () => {
                resolve();
            }
            scriptEl.onerror = () => {
                reject(new Error(`Failed to load Prism core script from ${this.cdnBase_}${coreScript}`));
            };
            document.body.appendChild(scriptEl);
        });
        this.promises_.push(corePromise);
        otherScripts.forEach((script) => {
            const promise = new Promise<void>((resolve, reject) => {
                // wait for core script to load before loading plugins to ensure correct execution order
                corePromise.then(() => {
                    const scriptEl = document.createElement("script");
                    scriptEl.src = `${this.cdnBase_}${script}`;
                    scriptEl.async = true;
                    scriptEl.onload = () => {
                        resolve();
                    }
                    scriptEl.onerror = () =>
                        reject(new Error(`Failed to load Prism plugin script from ${this.cdnBase_}${script}`));
                    document.body.appendChild(scriptEl);
                });
            });
            this.promises_.push(promise);
        });
        // we could load stylesheets in parallel
        // stylesheets do not cause errors and will take effect once loaded, so we don't need to track their loading status
        const themeLinkEl = document.createElement("link");
        themeLinkEl.rel = "stylesheet";
        themeLinkEl.href = `${this.cdnBase_}${Themes[theme]}`;
        document.head.appendChild(themeLinkEl);
        this.themeElement_ = themeLinkEl;
        stylesheets.forEach((stylesheet) => {
            const linkEl = document.createElement("link");
            linkEl.rel = "stylesheet";
            linkEl.href = `${this.cdnBase_}${stylesheet}`;
            document.head.appendChild(linkEl);
        });
    }
    /**
     * 高亮指定元素。
     * @param e 元素
     */
    highlight(e: Element) {
        Promise.all(this.promises_)
            .then(() => {
                window.Prism.highlightElement(e);
            });
    }
    /**
     * 高亮所有元素。
     * @param e 开始高亮的根元素，若缺省则默认为 `document.body`。
     */
    async highlightAll(e?: Element) {
        await Promise.all(this.promises_);
        // Add filename labels to code blocks with data-filename
        const root = e ?? document.body;
        root.querySelectorAll<HTMLElement>("pre > code[data-filename]").forEach(code => {
            const pre = code.parentElement as HTMLPreElement;
            if (pre.querySelector(".code-filename")) return; // already added
            const filename = code.getAttribute("data-filename")!;
            const label = document.createElement("div");
            label.className = "code-filename";
            label.textContent = filename;
            pre.insertBefore(label, pre.firstChild);
        });
        if (e) {
            await window.Prism.highlightAllUnder(e);
        } else {
            await window.Prism.highlightAll();
        }
    }
    /**
     * 在指定根元素下完成代码块的预处理（文件名标签、行号兼容）并高亮。
     * 供 Vue 代码块组件复用，使高亮逻辑集中在此处。
     * @param root 根元素，仅处理其内部的 `pre > code`。
     */
    async prepareAndHighlight(root: HTMLElement) {
        await Promise.all(this.promises_);
        this.keepCompatibilityWithRmd(root);
        root.querySelectorAll<HTMLElement>("pre > code[data-filename]").forEach(code => {
            const pre = code.parentElement as HTMLPreElement;
            if (pre.querySelector(".code-filename")) return; // already added
            const filename = code.getAttribute("data-filename")!;
            const label = document.createElement("div");
            label.className = "code-filename";
            label.textContent = filename;
            pre.insertBefore(label, pre.firstChild);
        });
        await window.Prism.highlightAllUnder(root);
    }
    /**
     * 保持与 R Markdown 兼容性。
     * @param root 处理范围的根元素，缺省为 `document`。
     */
    keepCompatibilityWithRmd(root: ParentNode = document) {
        // R Markdown 中使用 code-line-numbers="true" 来显示代码行号
        // 使用 code-line-numbers="1-2,3,4,5" 来高亮指定行
        root.querySelectorAll("pre > code").forEach(e => {
            const code_line_numbers = e.getAttribute("code-line-numbers")?.trim() ?? "";
            if (code_line_numbers === "true") {
                (e.parentNode as HTMLPreElement).classList.add("line-numbers");
            } else if (code_line_numbers?.match(/^(?:\d+(?:-\d+)?)(?:,\d+(?:-\d+)?)*$/)) { // 匹配高亮指定行的模式串
                (e.parentNode as HTMLPreElement).classList.add("line-numbers");
                (e.parentNode as HTMLPreElement).setAttribute("data-line", code_line_numbers);
            }
        });
    }
    /**
     * 切换主题。
     * @param theme 主题名称，必须是 Themes 中定义的主题之一
     * @description 切换主题后，需要按需重新高亮。
     */
    setTheme(theme: string) {
        if (!(theme in Themes)) {
            throw new Error(`Unknown theme: ${theme}`);
        }
        if (theme === this.theme_) {
            return;
        }
        this.themeElement_.remove(); // remove the style from DOM
        const linkEl = document.createElement("link");
        linkEl.rel = "stylesheet";
        linkEl.href = `${this.cdnBase_}${Themes[theme]}`;
        document.head.appendChild(linkEl);
        this.themeElement_ = linkEl;
        this.theme_ = theme;
        linkEl.onload = () => {
            document.documentElement.offsetHeight; // force reflow to ensure the new theme takes effect immediately
        }
    }
}

const sharedHighlighters = new Map<string, CodeHighlighter>();

export function getSharedCodeHighlighter(options: { cdnBase: string; theme?: string }) {
    const theme = options.theme || "prism-default";
    const cdnBase = options.cdnBase.endsWith("/") ? options.cdnBase : `${options.cdnBase}/`;
    const key = cdnBase;
    let highlighter = sharedHighlighters.get(key);
    if (!highlighter) {
        highlighter = new CodeHighlighter({ cdnBase, theme });
        sharedHighlighters.set(key, highlighter);
    }
    return highlighter;
}
