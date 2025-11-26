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
  render(image: HTMLImageElement, code: string): Promise<HTMLImageElement> {
    const ret = new Promise<HTMLImageElement>((resolve, reject) => {
      this.promise
      .then(() => {
        const id = `mermaid-${uuidv4()}`;
        this.mermaid?.render(id, code)
        .then(({ svg }) => {
          const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
          const url = URL.createObjectURL(svgBlob);
          image.src = url;
          resolve(image);
        })
        .catch(err => {
          reject(`Failed to render Mermaid diagram: ${err}`);
        });
      })
      .catch(err => {
        reject(`Mermaid is not initialized: ${err}`);
      });
    });
    return ret;
  }
}
