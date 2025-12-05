// Assume MathJax will be dynamically loaded

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MathJax: any;
  }
}
type Options = {
  type: "MathJax3" // 目前仅支持 MathJax3
  url: string,
  inline_indicator: string[][]
  block_indicator: string[][]
  processEscapes: boolean // 是否处理转义字符
}

export default class AsyncMathRenderer {
  private options_: Options = {
    type: "MathJax3",
    url: 'https://cdn.macrohard.fun/assets/node_modules/mathjax/es5/tex-chtml-full.js',
    inline_indicator: [['$', '$'], ['\\(', '\\)']],
    block_indicator: [['$$', '$$'], ['\\[', '\\]']],
    processEscapes: true
  }
  private load_promise_: Promise<void>
  constructor(options: Partial<Options>) {
    // Object.assign(this.options_, options)
    this.options_ = { ...this.options_, ...options } as Options;
    this.load_promise_ = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script")
      if (this.options_.type === "MathJax3") {
        window.MathJax = {
          startup : {
            typeset: false
          },
          tex: {
            tags: "ams",
            inlineMath: this.options_.inline_indicator,
            displayMath: this.options_.block_indicator,
            processEscapes: this.options_.processEscapes
          },
          chtml: {
            scale: 1.25
          }
        }
        script.async = true
        script.src = this.options_.url
        script.onload = () => {
          console.debug("MathJax3 loaded successfully.")
          resolve()
        }
        script.onerror = (e) => {
          console.error(`Failed to load ${this.options_.type}: ${e}.`)
          reject()
        }
      } else {
        console.error(`Math render engine ${this.options_.type} is not supported!`)
        reject()
      }
      document.body.appendChild(script)
    })
  }
  public async render_all(params?: any) {
    await this.load_promise_
    .then(() => {
      const elements = document.querySelectorAll(".math.inline, .math.block");
      elements.forEach((element) => {
        // MathJax.typeset([element]); // ❌ may throw retry error
        window.MathJax.typesetPromise([element]).catch((e: Error) => { // ✅ handles async loading
          console.error("MathJax typeset error:", e);
        });
      });
    })
    .catch(e => {
      console.error(e)
    })
  }
}
