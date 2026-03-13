import { defineEventHandler, getRequestURL } from "h3";
import { promises as fs } from "fs";
import path from "path";
import YAML from "js-yaml";
import { resolve } from "path"; // Used in generateMetadata

// todo: load from env
const DOCUMENT_ROOT = process.env.DOCUMENT_ROOT || "C:\\Users\\Silver\\Develop\\macrohard-blog";

const hrefFields = ["href", "footer", "csl", "bibliography", "logo", "homepage", "favicon", "back"];

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event);
  if (url.pathname.endsWith(".metadata.json")) {
    // Decode URI component to handle spaces and special chars
    const rawPath = decodeURIComponent(url.pathname.slice(0, -14)); // Remove .metadata.json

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
  } else {
    // forr normal requests, we first search in DOCUMENT_ROOT, if not found, we fallback to public directory in the project (for static assets)
    const relativePath = decodeURIComponent(url.pathname.slice(1)); // Remove leading slash
    const fullPath = resolve(DOCUMENT_ROOT, relativePath);
    try {
      const content = await fs.readFile(fullPath);
      return content; // Auto-handled by Nuxt, will set appropriate headers
    } catch {
      // If not found in DOCUMENT_ROOT, fallback to public directory
      const fallbackPath = resolve(process.cwd(), "public", relativePath);
      try {
        const content = await fs.readFile(fallbackPath);
        return content;
      } catch {
        // Not found anywhere — do nothing, let Nuxt handle the request (SSR page rendering, etc.)
        return;
      }
    }
  }
});

function absolutizeHref(obj: unknown, rcd: string) {
  if (typeof obj === "object" && obj !== null) {
    // Object
    for (const key in obj) {
      const val = (obj as Record<string, string | null>)[key];
      if (hrefFields.includes(key) && typeof val === "string") {
        if (val.startsWith("/")) continue; // absolute path starting with /
        if (/^[a-zA-Z]+:/.test(val)) continue; // absolute URL starting with protocol
        // Use posix for URL paths
        const absolute_href = `/${path.posix.join(rcd, val)}`;
        (obj as Record<string, string | null>)[key] = absolute_href;
      } else if (typeof val === "object" || Array.isArray(val)) {
        absolutizeHref(val, rcd);
      }
    }
  } else if (Array.isArray(obj)) {
    // Array
    for (const item of obj) {
      if (typeof item === "object" || Array.isArray(item)) {
        absolutizeHref(item, rcd);
      }
    }
  }
}

async function generateMetadata(localAbsolutePath: string): Promise<Record<string, string | null>> {
  let mt: Record<string, string | null> = {
    title: "404 Not Found",
    content: "",
    status: "ERROR",
  };
  let dir = path.dirname(localAbsolutePath); // the containing directory
  let markdownBaseName = path.basename(localAbsolutePath); // the base name without extension

  if (await isDirectory(localAbsolutePath)) {
    dir = localAbsolutePath; // if the path itself is a directory, use it directly
    markdownBaseName = "index"; // default to index for directory
  }

  // console.log("directory:", dir);
  const markdownContent = await resolveMarkdownFile(dir, markdownBaseName);

  if (markdownContent !== null) {
    mt.status = "OK";
    mt.title = "Untitled"; // default title
    const match = markdownContent.match(/^\s*---([\s\S]*?)---\s*/);
    if (match && match[1]) {
      const metadataStr = match[1].trim();
      mt.content = markdownContent.slice(match[0].length); // remove YAML metadata
      try {
        const _mt = YAML.load(metadataStr) as Record<string, string | null>;
        mt = { ...mt, ..._mt }; // inline metadata has higher priority than initial metadata
      } catch {
        // ignore YAML parsing errors
      }
    }
  }

  let acd = dir; // absolute current directory
  let rcd = path.relative(DOCUMENT_ROOT, acd); // relative current directory

  // Windows path separator replacement
  absolutizeHref(mt, rcd.replace(/\\/g, "/"));

  while (true) {
    const metadataPath = path.join(acd, "metadata.yml");
    const metadataContent = await resolveTextFile(metadataPath);
    if (metadataContent) {
      try {
        const _mt = YAML.load(metadataContent) as Record<string, string | null>;
        absolutizeHref(_mt, rcd.replace(/\\/g, "/")); // convert Windows path to URL path
        mt = { ..._mt, ...mt }; // parent metadata has lower priority than child
      } catch {
        // ignore YAML parsing errors
      }
    }
    const parentDir = path.dirname(acd);
    if (parentDir === acd) break; // reached root
    acd = parentDir;
    rcd = path.relative(DOCUMENT_ROOT, acd);
  }

  if (mt.csl) {
    let cslPath = mt.csl;
    if (path.isAbsolute(cslPath)) {
      cslPath = path.normalize(path.join(DOCUMENT_ROOT, mt.csl));
    } else {
      cslPath = path.join(dir, mt.csl);
    }
    if (await isFile(cslPath)) {
      const csl = await resolveTextFile(cslPath);
      mt.csl = csl;
    } else {
      mt.csl = null;
    }
  }

  if (mt.bibliography) {
    let bibliographyPath = mt.bibliography;
    if (path.isAbsolute(bibliographyPath)) {
      bibliographyPath = path.normalize(path.join(DOCUMENT_ROOT, mt.bibliography));
    } else {
      bibliographyPath = path.join(dir, mt.bibliography);
    }
    if (await isFile(bibliographyPath)) {
      const bibliography = await resolveTextFile(bibliographyPath);
      mt.bibliography = bibliography;
    } else {
      mt.bibliography = null;
    }
  }

  return mt;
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
    const markdownPath = path.join(dir, `${name}${suffix}`);
    // Use path.resolve here too if needed, but path.join is usually enough if dir is absolute
    const filePath = path.resolve(DOCUMENT_ROOT, markdownPath);
    const content = await resolveTextFile(filePath);
    if (content !== null) {
      return content;
    }
  }
  return null;
}
