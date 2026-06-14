declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MathJax: any;
  }
}

type Options = {
  cdnBase: string;
  inlineIndicator: [string, string][];
  blockIndicator: [string, string][];
  processEscapes: boolean;
  /**
   * Global scale factor for MathJax CHTML output (default: 1).
   * Increase for reveal.js layouts to compensate for the CSS transform
   * scale that reveal applies to slides — MathJax measures the large
   * reveal font and produces a small font-size%, which then gets further
   * shrunk by reveal's transform.
   */
  scale?: number;
};

export default class MathJaxRenderer {
  private promise_: Promise<void>;
  constructor(options: Options) {
    this.promise_ = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      window.MathJax = {
        startup: {
          typeset: false, // we'll call typeset manually after the script loads
        },
        tex: {
          tags: "ams",
          inlineMath: options.inlineIndicator,
          displayMath: options.blockIndicator,
          processEscapes: options.processEscapes,
        },
        chtml: {
          scale: options.scale ?? 1,
        },
      };
      script.async = true;
      script.src = `${options.cdnBase}/mathjax/es5/tex-chtml-full.js`;
      script.onload = () => {
        window.MathJax.startup.promise
          .then(() => {
            resolve();
          })
          .catch(reject);
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  public async typesetElement(el: Element) {
    await this.promise_;
    await window.MathJax.typesetPromise([el]).catch((err: any) => {
      console.error("MathJax typeset error:", err);
    });
  }
  public async typeset() {
    await this.promise_;
    const elements = document.querySelectorAll(".math.inline, .math.block");
    for (const el of elements) {
      await this.typesetElement(el);
    }
  }
}

const sharedRenderers = new Map<string, MathJaxRenderer>();

export function getSharedMathJaxRenderer(options: Options) {
  const cdnBase = options.cdnBase.endsWith("/") ? options.cdnBase.slice(0, -1) : options.cdnBase;
  const key = JSON.stringify({
    cdnBase,
    inlineIndicator: options.inlineIndicator,
    blockIndicator: options.blockIndicator,
    processEscapes: options.processEscapes,
    scale: options.scale ?? 1
  });
  let renderer = sharedRenderers.get(key);
  if (!renderer) {
    renderer = new MathJaxRenderer({
      ...options,
      cdnBase
    });
    sharedRenderers.set(key, renderer);
  }
  return renderer;
}
