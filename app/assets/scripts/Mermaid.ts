export default class MermaidRenderer {
    private domParser_: DOMParser;
    private static instanceCount = 0;
    private mermaid_?: any;
    private cdnBase_: string;
    private promise: Promise<void>;
    private init = {
        startOnLoad: false,
        theme: "default",
        flowchart: {
        useMaxWidth: true,
        htmlLabels: true
        },
        themeVariables: {
        fontSize: "var(--main-font-size)"
        },
        securityLevel: "loose", // 允许使用外部资源
    };
    constructor(options: {
        cdnBase: string,
        theme: string
    }) {
        this.cdnBase_ = options.cdnBase.endsWith('/') ? options.cdnBase : `${options.cdnBase}/`;
        this.promise = import(
            /* @vite-ignore */
            `${this.cdnBase_}mermaid/dist/mermaid.esm.min.mjs`
        ).then(m => {
            this.mermaid_ = m.default as any;
            this.mermaid_.initialize(this.init);
        }).catch(err => {
            console.error(`Failed to load Mermaid: ${err}`);
        });
        this.init.theme = options.theme === "dark" ? "dark" : "default";
        this.domParser_ = new DOMParser();
    }
    async setTheme(theme: string) {
        this.init.theme = theme;
        await this.promise.then(() => {
            this.mermaid_.reset();
            this.mermaid_.initialize(this.init);
        })
    }
    async render(code: string): Promise<HTMLElement | undefined> {
        await this.promise;
        return await this.mermaid_.render(`mermaid-${MermaidRenderer.instanceCount++}`, code).then(({ svg }: { svg: string }) => {
            const doc = this.domParser_.parseFromString(svg, "text/html");
            return doc.body.firstChild;
        }).catch((err: any) => {
            console.error(`Failed to render Mermaid diagram: ${err}`);
            return undefined;
        });
    }
    async renderAll(container?: HTMLElement) {
        if (!container) {
            container = document.body;
        }
        // get all pre > code[mermaid] elements
        const codeBlocks = container.querySelectorAll("pre:has(>code[mermaid])");
        for (const codeBlock of codeBlocks) {
            const code = (codeBlock.firstChild as HTMLElement).textContent;
            const svg = await this.render(code);
            if (svg) {
                // save attributes
                svg.setAttribute("data-source-code", code);
                const pre = codeBlock;
                const attributes = codeBlock.attributes;
                for (const attr of attributes) {
                    svg.setAttribute(attr.name, attr.value);
                }
                if (pre) {
                    pre.replaceWith(svg);
                }
            }
        }
        // get all img[mermaid] elements (for dynamically updated diagrams)
        const imgElements = container.querySelectorAll("svg[mermaid]");
        for (const img of imgElements) {
            const code = img.getAttribute("data-source-code");
            if (code) {
                const newImg = await this.render(code);
                if (newImg) {
                    // save attributes
                    const attributes = img.attributes;
                    for (const attr of attributes) {
                        newImg.setAttribute(attr.name, attr.value);
                    }
                    img.replaceWith(newImg);
                }
            }
        }
    }
};
