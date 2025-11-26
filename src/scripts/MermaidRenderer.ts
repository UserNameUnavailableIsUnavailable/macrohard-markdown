import { v4 as uuidv4 } from 'uuid';

type Config = {
  js: string;
  init: object;
}

type Mermaid = {
  initialize: (init: object) => void;
  render: (id: string, spec: string) => Promise<{ svg: string; html: string }>;
};

export class MermaidRenderer {
  private static instanceCount = 0;
  private config: Config;
  private mermaid?: Mermaid;
  private promise: Promise<void>;
  constructor(config: Config) {
    this.config = config;

    this.promise = import (/* @vite-ignore */ this.config.js)
    .then(m => {
      this.mermaid = m.default as Mermaid;
      this.mermaid.initialize(this.config.init);
    })
    .catch(err => {
      console.error(`Failed to load Mermaid: ${err}`);
    });
  }
  render(opts: {
    container: HTMLElement,
    caption?: string,
    code: string
  }) {
    this.promise
    .then(() => {
      const id = `mermaid-${uuidv4()}`;
      this.mermaid?.render(id, opts.code).then(({ svg }) => {
        const image = document.createElement("img");
        const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(svgBlob);
        image.src = url;
        image.style.width = "100%";
        image.style.height = "auto";
        image.style.display = "block";
        image.setAttribute("data-viewable", "");
        opts.container.appendChild(image);
        if (opts.caption) {
          const captionEl = document.createElement("figcaption");
          captionEl.innerHTML = opts.caption;
          image.alt = captionEl.textContent || "";
          opts.container.appendChild(captionEl);
        }
      });
    })
    .catch(err => {
      console.error(`Failed to render Mermaid diagram: ${err}`);
    });
  }
}
