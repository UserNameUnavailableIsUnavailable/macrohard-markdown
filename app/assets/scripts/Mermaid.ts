export default class MermaidRenderer {
    private domParser_: DOMParser;
    private static instanceCount = 0;
    private mermaid_?: any;
    private cdnBase_: string;
    private promise: Promise<void>;
    private init = {
        startOnLoad: false,
        theme: "base",
        flowchart: {
        useMaxWidth: true,
        },
        themeVariables: {
            fontSize: "24px"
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
        console.log("MermaidRenderer init", this.init);
        this.domParser_ = new DOMParser();
    }
    async setTheme(theme: string) {
        this.init.theme = theme === "dark" ? "dark" : "default";
        await this.promise.then(() => {
            this.mermaid_.initialize(this.init);
        });
    }
    async render(code: string): Promise<HTMLElement | undefined> {
        await this.promise;
        return await this.mermaid_.render(`mermaid-${MermaidRenderer.instanceCount++}`, code).then(({ svg }: { svg: string }) => {
            const doc = this.domParser_.parseFromString(svg, "text/html");
            const svgEl = doc.body.firstChild as HTMLElement;
            svgEl.setAttribute("data-mermaid", ""); // 标记为 Mermaid 渲染的 SVG
            return svgEl;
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
                    if (attr.name.startsWith("data-") || attr.name in [
                        "id", "class", "style"
                    ]) {
                        svg.setAttribute(attr.name, attr.value);
                    }
                }
                if (pre) {
                    pre.replaceWith(svg);
                }
            }
        }
        const svgElements = container.querySelectorAll("svg[data-mermaid]");
        for (const svg of svgElements) {
            const code = svg.getAttribute("data-source-code");
            if (code) {
                const newSvg = await this.render(code);
                if (newSvg) {
                    for (const attr of svg.attributes) {
                        if (attr.name.startsWith("data-") || attr.name in [
                            "id", "class", "style"
                        ]) {
                            newSvg.setAttribute(attr.name, attr.value);
                        }
                    }
                    svg.replaceWith(newSvg);
                }
            }
        }
    }
};
