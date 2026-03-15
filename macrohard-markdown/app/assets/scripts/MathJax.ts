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
          scale: 1.25,
        },
      };
      script.async = true;
      script.src = `${options.cdnBase}es5/tex-chtml-full.js`;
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
  public typeset() {
    this.promise_
      .then(() => {
        const elements = document.querySelectorAll(".math.inline, .math.block");
        elements.forEach((el) => {
          window.MathJax.typesetPromise([el]).catch((err: any) => {
            console.error("MathJax typeset error:", err);
          });
        });
      })
      .catch((err) => {
        console.error("Failed to load MathJax:", err);
      });
  }
}
