import RevealMenu from "./RevealMenu.js";
import "./RevealMenu.css";

const revealScript = "reveal.js/dist/reveal.js";
const revealStyle = "reveal.js/dist/reveal.css";

const plugins = {
  RevealChalkboard: "reveal.js-plugins/chalkboard/plugin.js",
  RevealFullscreen: "reveal.js-plugins/fullscreen/plugin.js",
};

const scripts = ["@fortawesome/fontawesome-free/js/all.min.js"];

const styles = [
  "reveal.js-plugins/chalkboard/style.css",
  "@fortawesome/fontawesome-free/css/all.min.css",
];

function makeInit() {
  return {
    plugins: new Array<unknown>(),
    controls: true,
    progress: true,
    history: false,
    center: false,
    slideNumber: true,
    width: 1024,
    height: 768,
    margin: 0,
    transition: "slide",
    menu: {
      side: "left",
      width: "normal",
      markers: true,
      transitions: true,
      openButton: false,
      titleSelector: "h1, h2, h3",
    },
    display: "block",
  };
}

declare global {
  interface Window {
    Reveal: any;
    RevealFullscreen: any;
    RevealChalkboard: any;
  }
}

export default class RevealSlideshow {
  private init_ = makeInit();
  private promises_: Promise<void>[] = [];
  private cdnBase_: string;
  private reveal_: any;
  private deck_: any;
  constructor(options: { cdnBase: string }) {
    this.cdnBase_ = options.cdnBase.endsWith("/") ? options.cdnBase : options.cdnBase + "/";
    // import Reveal from CDN
    const corePromise = new Promise<void>((resolve, reject) => {
      const scriptEl = document.createElement("script");
      scriptEl.src = `${this.cdnBase_}${revealScript}`;
      scriptEl.async = true;
      scriptEl.onload = () => {
        // store the class; we'll create an instance after all plugins are ready
        this.reveal_ = window.Reveal;
        resolve();
      };
      scriptEl.onerror = () => {
        reject(new Error(`Failed to load Reveal core script from ${this.cdnBase_}${revealScript}`));
      };
      document.body.appendChild(scriptEl);
    });
    this.promises_.push(corePromise);
    // NOTE: reveal.css is intentionally NOT injected here in the constructor.
    // It is injected inside initialize(), which runs from onMounted(), so that
    // it is appended to <head> AFTER Vite has already injected all framework
    // CSS (tailwind, nuxt-ui, component styles). This guarantees reveal.css
    // is last in source order and wins the cascade.
    // import additional scripts
    scripts.forEach((script) => {
      const scriptEl = document.createElement("script");
      scriptEl.src = `${this.cdnBase_}${script}`;
      scriptEl.async = true;
      scriptEl.onerror = () => {
        console.error(`Failed to load Reveal additional script from ${this.cdnBase_}${script}`); // additional script load failure is not critical, so we just log the error and continue
      };
      document.body.appendChild(scriptEl);
    });
  }
  private loadPlugins() {
    const corePromise = this.promises_[0] as Promise<void>;
    this.init_.plugins.push(RevealMenu);
    Object.entries(plugins).forEach(([name, path]) => {
      const promise = new Promise<void>((resolve, reject) => {
        corePromise.then(() => {
          const scriptEl = document.createElement("script");
          scriptEl.src = `${this.cdnBase_}${path}`;
          scriptEl.async = true;
          scriptEl.onload = () => {
            // @ts-expect-error we know these plugins will be attached to the window object by the scripts we just loaded
            this.init_.plugins.push(window[name]);
            resolve();
          };
          scriptEl.onerror = () => {
            console.error(`Failed to load Reveal plugin script from ${this.cdnBase_}${path}`); // plugin load failure is not critical, so we just log the error and resolve anyway
            resolve();
          };
          document.body.appendChild(scriptEl);
        });
      });
      this.promises_.push(promise);
    });
  }
  private injectStylesheets(extra: string[] = []) {
    // Inject reveal.css + plugin styles. Called from initialize() (i.e. from
    // onMounted) so that these <link> tags land in <head> after all Vite-
    // injected framework CSS, ensuring reveal wins the cascade.
    const allStyles = [revealStyle, ...styles, ...extra];
    allStyles.forEach((style) => {
      const linkEl = document.createElement("link");
      linkEl.rel = "stylesheet";
      linkEl.href = `${this.cdnBase_}${style}`;
      document.head.appendChild(linkEl);
    });
  }
  public async setup(
    el: HTMLElement,
    options: {
      plugins: boolean;
      width: number;
      height: number;
    }
  ) {
    if (this.deck_) {
      this.deck_.destroy();
      this.deck_ = new this.reveal_(el, {
        embedded: true,
        keyboardCondition: "focused",
      });
      return this.deck_.initialize(this.init_);
    }
    // Inject stylesheets now (from onMounted), after Vite CSS is settled.
    this.injectStylesheets();
    if (options.plugins) {
      this.loadPlugins();
    }
    this.init_.width = options.width;
    this.init_.height = options.height;
    await Promise.all(this.promises_).then(() => {
      this.deck_ = new this.reveal_(el, {
        embedded: true,
        keyboardCondition: "focused",
      });
    });
    return this.deck_.initialize(this.init_);
  }
  public getPlugins() {
    if (!this.deck_) {
      return [];
    }
    return this.deck_.getPlugins();
  }
  public getInstance() {
    return this.deck_;
  }
  public getPlugin(name: string) {
    if (!this.deck_) {
      return null;
    }
    return this.deck_.getPlugin(name);
  }
  public layout(options: { width: number; height: number }) {
    Promise.all(this.promises_).then(() => {
      if (this.deck_) {
        this.deck_.configure({ width: options.width, height: options.height });
        this.deck_.layout();
      }
    });
  }
}
