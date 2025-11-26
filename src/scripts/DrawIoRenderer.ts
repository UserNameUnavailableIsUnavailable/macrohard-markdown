import { v4 as uuidv4 } from 'uuid';

type Config = {
  js: string;   // URL to viewer.min.js
  init?: object; // optional viewer config
};

type DrawIoViewer = {
  // The viewer processes elements with data-mxgraph attributes
  processElements: () => void;
};

declare global {
  interface Window {
    GraphViewer: DrawIoViewer;
  }
}

export class DrawIoRenderer {
  private config: Config;
  private viewer?: DrawIoViewer;
  private promise: Promise<void>;

  constructor(config: Config) {
    this.config = config;
    /* @vite-ignore */
    this.promise = import(/* @vite-ignore */ this.config.js)
      .then(m => {
        // viewer.min.js attaches GraphViewer to window
        this.viewer = window.GraphViewer;
        if (!this.viewer) {
          throw new Error("GraphViewer not found in loaded module.");
        }
      })
      .catch(err => {
        console.error(`Failed to load Draw.io viewer: ${err}`);
      });
  }

  render(container: HTMLElement, xml: string) {
    this.promise
      .then(() => {
        // Prepare config for viewer
        const config = {
          xml: xml,
          highlight: "#0000ff",
          nav: true,
          zoom: 1.0,
          page: 0,
          ...(this.config.init || {})
        };
        // Attach data-mxgraph attribute
        container.classList.add("mxgraph");
        container.setAttribute("data-mxgraph", JSON.stringify(config));

        // Ask viewer to process elements
        this.viewer?.processElements();
      })
      .catch(err => {
        console.error(`Failed to render Draw.io diagram: ${err}`);
      });
  }
}
