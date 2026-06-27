import { defineEventHandler, getRequestURL, setResponseHeader } from "h3";
import type { H3Event } from "h3";
import { promises as fs } from "fs";
import Path from "path";
import YAML from "js-yaml";
import mime from "mime";
import { resolve } from "path"; // Used in generateMetadata
import type { Metadata } from "@/assets/scripts/markdown/types";

// TODO: make runtimeConfig resolve a module
const runtimeConfig = useRuntimeConfig();
console.log("Runtime config:", runtimeConfig); // Log the entire runtimeConfig for debugging
const SERVER_ROOT = runtimeConfig.serverRoot as string;
const DOCUMENT_ROOT = runtimeConfig.documentRoot as string;
const SEO = runtimeConfig.seo;
const ORIGIN = (() => {
    const protocol = runtimeConfig.protocol as string;
    const serverName = runtimeConfig.serverName as string;
    const outboundPort = runtimeConfig.outboundPort;
    if (protocol === "http" && outboundPort === 80) {
        return `http://${serverName}`;
    } else if (protocol === "https" && outboundPort === 443) {
        return `https://${serverName}`;
    } else {
        return `${protocol}://${serverName}:${outboundPort}`;
    }
})();

const hrefFields = ["href", "footer", "csl", "bibliography", "logo", "homepage", "favicon", "back"];
const inlineFields = ["csl", "bibliography", "footer"]; // we need to read the path specified in these fields and replace them with the actual content, because they are meant to be included inline in the HTML, not as links

export default defineEventHandler(async (event) => {
    const url = getRequestURL(event);
    const timepoint = new Date().toUTCString();

    if (url.pathname.endsWith(".metadata.json")) {
        // Decode URI component to handle spaces and special chars
        const rawPath = decodeURIComponent(url.pathname.slice(0, -14)); // Remove .metadata.json
        console.log(`[${timepoint}] Request: ${rawPath}`);
        // Ensure path is relative to DOCUMENT_ROOT by stripping leading slash
        const relativePath = rawPath.startsWith("/") ? rawPath.slice(1) : rawPath;
        // Resolve full path
        const fullPath = resolve(DOCUMENT_ROOT, relativePath);

        try {
            const metadata = await generateMetadata(fullPath);
            return metadata; // Auto-serialized to JSON
        } catch (e) {
            console.error("Error generating metadata:", e);
            // Return error or partial metadata? Original returned metadata with status ERROR if something failed early, usually not throwing.
            // But generateMetadata handles its own errors mostly.
            return { status: "ERROR", message: "Internal Server Error" };
        }
    } else if (url.pathname === "/sitemap.xml") {
        if (SEO) {
            // Serve sitemap.xml
            const sitemapXml = await generateSitemap();
            setResponseHeader(event, "Content-Type", "application/xml; charset=utf-8");
            return sitemapXml;
        } else { // generate 404
            setResponseHeader(event, "Content-Type", "text/plain; charset=utf-8");
            return "404 Not Found";
        }
    } else if (url.pathname === "/robots.txt") {
        if (SEO) {
            setResponseHeader(event, "Content-Type", "text/plain; charset=utf-8");
            return `User-agent: *\n` +
                `Sitemap: ${ORIGIN}/sitemap.xml\n`;
        } else {
            setResponseHeader(event, "Content-Type", "text/plain; charset=utf-8");
            return "404 Not Found";
        }
    } else {
        // for normal requests, we first search in DOCUMENT_ROOT, if not found, we fallback to public directory in the project (for static assets)
        const relativePath = decodeURIComponent(url.pathname.slice(1)); // Remove leading slash
        const fullPath = resolve(DOCUMENT_ROOT, relativePath);
        try {
            const content = await fs.readFile(fullPath);
            setFileContentType(event, fullPath);
            return content;
        } catch {
            // If not found in DOCUMENT_ROOT, fallback to public directory
            const fallbackPath = resolve(SERVER_ROOT, relativePath);
            try {
                const content = await fs.readFile(fallbackPath);
                setFileContentType(event, fallbackPath);
                return content;
            } catch {
                // Not found anywhere — do nothing, let Nuxt handle the request (SSR page rendering, etc.)
                return;
            }
        }
    }
});

function setFileContentType(event: H3Event, filePath: string) {
    const contentType = mime.getType(filePath);
    if (!contentType) {
        return;
    }
    const withCharset = contentType.startsWith("text/")
        || contentType === "application/javascript"
        || contentType === "application/json"
        || contentType === "image/svg+xml";
    setResponseHeader(event, "Content-Type", withCharset ? `${contentType}; charset=utf-8` : contentType);
}

function absolutizeHref(obj: unknown, posixRelativeDirectoryInDocumentRoot: string) {
    if (typeof obj === "object" && obj !== null) {
        // Object
        for (const key in obj) {
            const val = (obj as Record<string, unknown>)[key] ?? ""; // treat null as empty string for href fields
            if (hrefFields.includes(key) && typeof val === "string") {
                if (val.startsWith("/")) continue; // absolute path starting with /
                if (/^[a-zA-Z]+:/.test(val)) continue; // absolute URL starting with protocol
                // Use posix for URL paths
                const absolute_href = `/${Path.posix.join(posixRelativeDirectoryInDocumentRoot, val)}`;
                (obj as Record<string, string | null>)[key] = absolute_href;
            } else if (typeof val === "object" || Array.isArray(val)) {
                absolutizeHref(val, posixRelativeDirectoryInDocumentRoot);
            }
        }
    } else if (Array.isArray(obj)) {
        // Array
        for (const item of obj) {
            if (typeof item === "object" || Array.isArray(item)) {
                absolutizeHref(item, posixRelativeDirectoryInDocumentRoot);
            }
        }
    }
}

async function generateMetadata(localAbsolutePath: string): Promise<Metadata> {
    let mt: Metadata = {
        title: "",
        format: "html",
        content: "404 Not Found",
        __reserved__: {
            isDirectory: false,
            status: 404
        },
        cdn: "",
    };
    let containingDirectory = Path.dirname(localAbsolutePath); // the containing directory
    let markdownBaseName = Path.basename(localAbsolutePath); // the base name without extension
    if (await isDirectory(localAbsolutePath)) {
        containingDirectory = localAbsolutePath; // if the path itself is a directory, use it directly
        markdownBaseName = "index"; // default to index for directory
        mt.__reserved__.isDirectory = true;
        mt.__reserved__.status = 200; // found markdown file, set status to 200
    }
    const parts = Path.relative(DOCUMENT_ROOT, containingDirectory) // get path relative to document root
        .split(Path.sep).reverse(); // make it a stack
    parts.push(""); // add root as empty string

    let localAbsoluteCurrentDirectory = DOCUMENT_ROOT; // current directory starts from document root
    let posixRelativeCurrentDir = ""; // relative path from document root to current directory, used for absolutizing hrefs in metadata
    while (parts.length > 0) {
        const part = parts.pop();
        localAbsoluteCurrentDirectory = Path.join(localAbsoluteCurrentDirectory, part ?? ""); // build path from root to current directory
        posixRelativeCurrentDir = Path.posix.join(posixRelativeCurrentDir, part ?? ""); // build relative path from root to current directory
        const metadataPath = Path.join(localAbsoluteCurrentDirectory, "metadata.yml");
        const metadataContent = await resolveTextFile(metadataPath);
        if (metadataContent) {
            try {
                const _mt = YAML.load(metadataContent) as Record<string, string | null>;
                absolutizeHref(
                    _mt,
                    posixRelativeCurrentDir
                );
                mt = { ...mt, ..._mt }; // item metadata overrides parent metadata
            } catch {
                // ignore YAML parsing errors
            }
        }
    }

    // handle inline metadata
    let markdownContent = await resolveMarkdownFile(containingDirectory, markdownBaseName);
    if (markdownContent !== null) {
        mt.title = "Untitled"; // default title
        mt.__reserved__.status = 200; // found markdown file, set status to 200
        const match = markdownContent.match(/^\s*---([\s\S]*?)---\s*/);
        if (match && match[1]) {
            const metadataStr = match[1].trim();
            mt.content = markdownContent.slice(match[0].length); // remove YAML metadata
            try {
                const _mt = YAML.load(metadataStr) as Record<string, string | null>;
                absolutizeHref(
                    _mt,
                    posixRelativeCurrentDir
                );
                mt = { ...mt, ..._mt }; // inline metadata overrides directory-level metadata
            } catch {
                // ignore YAML parsing errors
            }
        } else {
            mt.content = markdownContent; // if no YAML metadata, use the whole content as markdown content
        }
    } else {
        // index
        if (markdownBaseName === "index" && mt.tree?.items) {
            mt.content = mt.tree.items.map((item) => `- [${item.title}](${item.href})`).join("\n"); // generate content from tree if index markdown not found
        }
    }

    // resolve inline fields (like bibliography) to actual content
    for (const field of inlineFields) {
        const path = (mt as Record<string, unknown>)[field];
        if (typeof path === "string") { // path are already absolutized
            const localPath = Path.join(DOCUMENT_ROOT, path.startsWith('/') ? path.slice(1) : path);
            const raw = await resolveTextFile(localPath);
            if (raw !== null) {
                (mt as Record<string, unknown>)[field] = raw; // replace path with actual content
            } else {
                (mt as Record<string, unknown>)[field] = null; // if file not found, set to null
            }
        }
    }
    if (mt.tree?.items) {
        await setTreeItemsType(mt.tree.items);
    }
    return mt;
}

async function setTreeItemsType(items: NonNullable<NonNullable<Metadata["tree"]>["items"]>) {
    for (const item of items) {
        if (item.href.match(/^[a-zA-Z]+:\/\//)) {
            item.type = "link"; // external link
        } else if (item.items) {
            item.type = "directory"; // directory if it has sub-items, even if the actual file exists, because we want to prioritize showing the sub-items in the tree
            await setTreeItemsType(item.items); // recursively set type for sub-items
        } else if (await isDirectory(Path.join(DOCUMENT_ROOT, item.href))) {
            try {
                const metadataPath = Path.join(DOCUMENT_ROOT, item.href, "metadata.yml");
                const metadataStat = await fs.stat(metadataPath);
                if (metadataStat.isFile()) {
                    item.type = "directory"; // directory if metadata.yml exists
                } else {
                    item.type = "file"; // file if metadata.yml does not exist
                }    
            } catch {
                item.type = "file"; // file if metadata.yml does not exist or error occurs
            }
        } else {
            item.type = "file"; // file
        }
    }
}

async function isFile(pathStr: string): Promise<boolean> {
    try {
        const stat = await fs.stat(pathStr);
        return stat.isFile();
    } catch {
        return false;
    }
}

async function isDirectory(pathStr: string): Promise<boolean> {
    try {
        const stat = await fs.stat(pathStr);
        return stat.isDirectory();
    } catch {
        return false;
    }
}

async function resolveTextFile(pathStr: string): Promise<string | null> {
    try {
        const content = await fs.readFile(pathStr, "utf8");
        return content;
    } catch {
        return null;
    }
}

async function resolveMarkdownFile(dir: string, name: string): Promise<string | null> {
    const suffixes = [".rmd", ".qmd", ".md", ".markdown"];
    for (const suffix of suffixes) {
        const markdownPath = Path.join(dir, `${name}${suffix}`);
        // Use path.resolve here too if needed, but path.join is usually enough if dir is absolute
        const filePath = Path.resolve(DOCUMENT_ROOT, markdownPath);
        const content = await resolveTextFile(filePath);
        if (content !== null) {
            return content;
        }
    }
    return null;
}

type SitemapUrlEntry = {
    loc: string;
    lastmod?: string;
    changefreq?: string;
    priority?: number;
};
const sitemapCacheTTL = 60 * 60 * 1000; // 1 hour
let sitemapCacheTimestamp = 0; // we can cache the sitemap in memory for a certain period of time to avoid regenerating it on every request, since it usually doesn't change that often
let sitemapCache: string = "";
async function generateSitemap() {
    // check if TTL expired
    if (Date.now() - sitemapCacheTimestamp < sitemapCacheTTL && sitemapCache) {
        return sitemapCache;
    }
    // traverse DOCUMENT_ROOT and find all metadata.yml files
    // we only care about series field present in each metadata.yml
    const metadataFiles: Record<string, string> = {}; // dir: content
    // BFS traversal to find all metadata.yml files
    const queue: Array<Array<string>> = [[]]; // start from document root
    let currentDir = DOCUMENT_ROOT;
    while (queue.length > 0) {
        // read current directory
        const parts = queue.shift()!;
        const currentDir = Path.join(DOCUMENT_ROOT, ...parts);
        try {
            const entries = await fs.readdir(currentDir, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    queue.push([...parts, entry.name]); // add subdirectory to queue
                } else if (entry.isFile() && entry.name === "metadata.yml") { // only look for metadata.yml files
                    const metadataPath = Path.join(currentDir, entry.name);
                    const content = await resolveTextFile(metadataPath);
                    if (content) {
                        // we join paths with `/` cuz this will be used to create urls
                        metadataFiles[parts.join('/')] = content; // store content with directory as key
                    }
                }
            }
        } catch {
        }
    }
    const sitemapUrls = await generateSitemapUrls(metadataFiles);
    // update cache
    sitemapCacheTimestamp = Date.now();
    // make XML
    sitemapCache = `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${sitemapUrls.map(url => `
      <url>
        <loc>${url.loc}</loc>
        ${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}
        ${url.changefreq ? `<changefreq>${url.changefreq}</changefreq>` : ''}
        ${url.priority !== undefined ? `<priority>${url.priority}</priority>` : ''}
      </url>
    `).join('')}
  </urlset>`;
    return sitemapCache;
}

async function generateSitemapUrls(metadataRecords: Record<string, string>): Promise<SitemapUrlEntry[]> {
    // resolve series in metadata
    // series:
    //   items:
    //   - title: foo
    //     href: bar
    //     items:
    //     - title: baz
    //       href: qux
    // Since we only care about url generation, we can ignore other fields in metadata.yml and only focus on series and href fields
    // now we have all metadata.yml
    const ret: SitemapUrlEntry[] = [];
    for (const dirName in metadataRecords) {
        const content = metadataRecords[dirName]!;
        try {
            const mt = YAML.load(content) as Record<string, unknown>;
            const series = mt.series;
            if (series && typeof series === "object") {
                const queue = [series]; // BFS traversal of series
                while (queue.length > 0) {
                    const node = queue.shift();
                    if (node && typeof node === "object") {
                        const href = (node as Record<string, unknown>).href;
                        if (typeof href === "string") {
                            if (href.match(/^[a-zA-Z]+:\/\//)) {
                                // if href is an absolute URL, we skip it
                                continue;
                            }
                            let path = Path.join(DOCUMENT_ROOT, href.startsWith('/') ? href.slice(1) : `${dirName}/${href}`);
                            if (path.endsWith("/")) {
                                path += "index";
                            } else if (path.endsWith(".html")) {
                                path = path.slice(0, -5); // remove .html suffix to get the markdown file path, we will resolve the actual file with markdown suffixes later in resolveMarkdownLastModifiedTime
                            }
                            // check if path is a directory, if so, we look for index in that directory
                            if (await isDirectory(path)) {
                                path += "/index"; // we will resolve the actual file with markdown suffixes later in resolveMarkdownLastModifiedTime
                            }
                            let lastModifiedTime: string | null = null;
                            for (const suffix of [".rmd", ".qmd", ".md", ".markdown"]) {
                                const markdownPath = `${path}${suffix}`;
                                if (!(await isFile(markdownPath))) {
                                    continue;
                                }
                                lastModifiedTime = await resolveFileLastModifiedTime(markdownPath);
                                if (!lastModifiedTime) {
                                    // set to current time if we fail to get last modified time, to ensure the URL is included in sitemap
                                    lastModifiedTime = new Date().toISOString();
                                }
                            }
                            if (lastModifiedTime) {
                                const pathname = href.startsWith('/') ? href : `/${dirName}/${href}`;
                                const item = {
                                    loc: `${ORIGIN}${pathname}`,
                                    lastmod: lastModifiedTime || undefined,
                                    changefreq: "daily",
                                };
                                ret.push(item);
                            }
                        }
                        const items = (node as Record<string, unknown>).items;
                        if (items && Array.isArray(items)) {
                            for (const item of items) {
                                if (typeof item === "object") {
                                    queue.push(item);
                                }
                            }
                        }
                    }
                }
            }
        } catch {

        }
    }
    return ret;
}

async function resolveFileLastModifiedTime(filePath: string): Promise<string | null> {
    const stat = fs.stat(filePath);
    return stat.then(s => s.mtime.toISOString()).catch(() => null);
}
