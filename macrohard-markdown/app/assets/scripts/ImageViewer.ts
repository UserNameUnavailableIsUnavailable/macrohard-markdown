import "@/assets/styles/image-viewer.css";

declare class Viewer {
  constructor(e: HTMLElement, opt: unknown);
  public static noConflict(): void;
  public destroy(): void;
  public hide(): void;
  public show(): void;
  public update(): void;
}

export default class ImageViewer {
  private viewer_: Viewer | null = null;
  private promise_: Promise<void>;
  private cdnRoot_: string;
  constructor(options: { cdnRoot: string }) {
    this.cdnRoot_ = options.cdnRoot.endsWith("/") ? options.cdnRoot : options.cdnRoot + "/";
    const scriptSrc = `${this.cdnRoot_}dist/viewer.min.js`;
    const styleSrc = `${this.cdnRoot_}dist/viewer.min.css`;

    this.promise_ = new Promise<void>((resolve, reject) => {
      const scriptEl = document.createElement("script");
      scriptEl.src = scriptSrc;
      scriptEl.async = true;
      scriptEl.onload = () => {
        resolve();
      };
      scriptEl.onerror = () => {
        reject(new Error(`Failed to load script: ${scriptSrc}`));
      };
      document.body.appendChild(scriptEl);
    });
    const styleEl = document.createElement("link");
    styleEl.rel = "stylesheet";
    styleEl.href = styleSrc;
    document.head.appendChild(styleEl);
  }
  install(el: HTMLElement) {
    this.promise_
      .then(() => {
        if (this.viewer_) {
          this.viewer_.destroy();
        }
        this.viewer_ = new Viewer(el, {});
      })
      .catch((error) => {
        console.error(error);
      });
  }
}
