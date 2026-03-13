type Plugin = {
  id?: string
  dependencies?: number[]
  before_load?: (() => void)
  cssRelativePath?: string
  jsRelativePath?: string
  after_load?: (() => void)
  promise?: Promise<void>
  cssEl?: HTMLLinkElement
  jsEl?: HTMLScriptElement
}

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

type Options = {
  theme?: string
  cdnRoot?: string
}

export default class CodeHighlighter {
  private promises_: Promise<void>[]
  private assets_root = "https://cdn.macrohard.fun/assets/node_modules/prismjs/";
  private plugins_: Map<number, Plugin> = new Map<number, Plugin>([
    [
      0,
      {
        id: "Core",
        jsRelativePath: "components/prism-core.min.js",
        cssRelativePath: Themes["default"],
        after_load: () => {
          window.Prism.manual = true
        }
      } as Plugin
    ],
    [
      1,
      {
        dependencies: [0],
        jsRelativePath: "plugins/toolbar/prism-toolbar.min.js",
        cssRelativePath: "plugins/toolbar/prism-toolbar.min.css"
      } as Plugin
    ],
    [
      2,
      {
        dependencies: [0, 1],
        jsRelativePath: "plugins/copy-to-clipboard/prism-copy-to-clipboard.min.js"
      } as Plugin
    ],
    [
      3,
      {
        dependencies: [0, 1],
        jsRelativePath: "plugins/show-language/prism-show-language.min.js"
      } as Plugin
    ],
    [
      4,
      {
        dependencies: [0, 1],
        jsRelativePath: "plugins/line-numbers/prism-line-numbers.min.js",
        cssRelativePath: "plugins/line-numbers/prism-line-numbers.min.css"
      } as Plugin
    ],
    [
      5,
      {
        dependencies: [0, 1],
        jsRelativePath: "plugins/line-highlight/prism-line-highlight.min.js",
        cssRelativePath: "plugins/line-highlight/prism-line-highlight.min.css"
      } as Plugin
    ],
    [
      6,
      {
        dependencies: [0, 1],
        jsRelativePath: "plugins/autoloader/prism-autoloader.min.js",
        after_load: () => {
          window.Prism.plugins.autoloader.languages_path = this.assets_root + 'components/'
        }
      } as Plugin
    ],
    [
      7,
      {
        dependencies: [0],
        jsRelativePath: "plugins/inline-color/prism-inline-color.min.js",
        cssRelativePath: "plugins/inline-color/prism-inline-color.min.css"
      } as Plugin
    ]
  ]);
  constructor(options?: Options) {
    if (options?.cdnRoot) {
      this.assets_root = options.cdnRoot;
    }
    if (options?.theme) {
      this.plugins_.forEach(plugin => {
        if (plugin.id === "Core") {
          plugin.cssRelativePath = Themes[options.theme as string] ?? Themes["default"];
        }
      })
    }
    this.promises_ = []
    const load = async (plugin: Plugin) => {
      if (plugin.dependencies) {
        for (const dep of plugin.dependencies) {
          const dep_plugin = this.plugins_.get(dep)
          if (dep_plugin) {
            await load(dep_plugin) // 等待所有依赖加载完毕
          }
        }
      }
      // 插件尚未被加载，则加载当前插件
      if (!plugin.promise) {
        plugin.promise = new Promise<void>((resolve, reject) => {
          if (plugin.cssRelativePath) {
            plugin.before_load?.(); // 加载前的操作
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = this.assets_root + plugin.cssRelativePath;
            document.head.appendChild(link);
            plugin.cssEl = link;
          }
          if (plugin.jsRelativePath) {
            const script = document.createElement("script");
            script.async = true;
            script.src = this.assets_root + plugin.jsRelativePath;
            script.onload = () => {
              resolve(); // 加载成功兑现
              plugin.after_load?.(); // 加载完成后的操作
            };
            script.onerror = () => {
              console.error(`Failed to load ${plugin.jsRelativePath}.`);
              reject(); // 加载失败拒绝
            };
            document.body.appendChild(script);
            plugin.jsEl = script;
          } else {
            plugin.after_load?.(); // 加载完成后的操作
            resolve(); // 不需要加载 JS 脚本，直接兑现
          }
        });
      }
      // 插件正在加载
      return plugin.promise; // 返回承诺
    }
    this.plugins_.forEach(p => {
      this.promises_.push(load(p)); // 加载所有插件
    })
  }
  /**
   * 高亮指定元素。
   * @param e 元素
   */
  async highlight(e: Element) {
    Promise.all(this.promises_)
      .then(() => {
        window.Prism.highlightElement(e);
      });
  }
  /**
   * 高亮所有元素。
   * @param e 开始高亮的根元素，若缺省则默认为 `document.body`。
   */
  async highlight_all(e?: Element) {
    if (!e) {
      e = document.body;
    }
    Promise.all(this.promises_)
      .then(() => {
        e.querySelectorAll("code[class*=language-]").forEach((code_block) => {
          window.Prism.highlightElement(code_block);
        });
      })
      .catch(e => {
        console.error(e);
      })
  }

  changeTheme(themeName: string) {
    // check if the theme exists in the Themes object, if not, skip
    if (!Themes[themeName]) {
      console.warn(`Theme ${themeName} not found. Skipping theme change.`);
      return;
    }
    const corePlugin = Array.from(this.plugins_.values()).find(plugin => plugin.id === "Core");
    if (corePlugin) {
      corePlugin.cssRelativePath = Themes[themeName];
      if (corePlugin.cssEl) {
        // remove from document
        document.head.removeChild(corePlugin.cssEl);
        // create new link element
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = this.assets_root + corePlugin.cssRelativePath;
        document.head.appendChild(link);
        corePlugin.cssEl = link; // update reference
      }
    }
  }

  /**
   * 保持与 R Markdown 兼容性。
   */
  keep_compatibility_with_rmd() {
    // R Markdown 中使用 code-line-numbers="true" 来显示代码行号
    // 使用 code-line-numbers="1-2,3,4,5" 来高亮指定行
    document.querySelectorAll("pre > code").forEach(e => {
      const code_line_numbers = e.getAttribute("code-line-numbers")?.trim() ?? "";
      if (code_line_numbers === "true") {
        (e.parentNode as HTMLPreElement).classList.add("line-numbers");
      } else if (code_line_numbers?.match(/^(?:\d+(?:-\d+)?)(?:,\d+(?:-\d+)?)*$/)) { // 匹配高亮指定行的模式串
        (e.parentNode as HTMLPreElement).classList.add("line-numbers");
        (e.parentNode as HTMLPreElement).setAttribute("data-line", code_line_numbers);
      }
    });
  }
}


