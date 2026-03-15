import { defineEventHandler, getRequestURL, setResponseHeader } from "h3";
import type { H3Event } from "h3";
import { promises as fs } from "fs";
import path from "path";
import YAML from "js-yaml";
import mime from "mime";
import { resolve } from "path"; // Used in generateMetadata
import type { Metadata } from "@/assets/scripts/markdown/types";

const SERVER_ROOT = process.env.SERVER_ROOT || `${process.cwd()}/public`;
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
      const val = (obj as Record<string, string | null>)[key];
      if (hrefFields.includes(key) && typeof val === "string") {
        if (val.startsWith("/")) continue; // absolute path starting with /
        if (/^[a-zA-Z]+:/.test(val)) continue; // absolute URL starting with protocol
        // Use posix for URL paths
        const absolute_href = `/${path.posix.join(posixRelativeDirectoryInDocumentRoot, val)}`;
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
    title: "404 Not Found",
    format: "html",
    content: "",
    __reserved__: {
      isDirectory: false
    },
    cdn: "",
  };
  let containingDirectory = path.dirname(localAbsolutePath); // the containing directory
  let markdownBaseName = path.basename(localAbsolutePath); // the base name without extension

  if (await isDirectory(localAbsolutePath)) {
    containingDirectory = localAbsolutePath; // if the path itself is a directory, use it directly
    markdownBaseName = "index"; // default to index for directory
    mt.__reserved__.isDirectory = true;
  }

  const parts = path.relative(DOCUMENT_ROOT, containingDirectory) // get path relative to document root
                .split(path.sep).reverse(); // make it a stack
  parts.push(""); // add root as empty string

  let localAbsoluteCurrentDirectory = DOCUMENT_ROOT; // current directory starts from document root
  let posixRelativeCurrentDir = ""; // relative path from document root to current directory, used for absolutizing hrefs in metadata
  while (parts.length > 0) {
    const part = parts.pop();
    localAbsoluteCurrentDirectory = path.join(localAbsoluteCurrentDirectory, part ?? ""); // build path from root to current directory
    posixRelativeCurrentDir = path.posix.join(posixRelativeCurrentDir, part ?? ""); // build relative path from root to current directory
    const metadataPath = path.join(localAbsoluteCurrentDirectory, "metadata.yml");
    const metadataContent = await resolveTextFile(metadataPath);
    if (metadataContent) {
      try {
        const _mt = YAML.load(metadataContent) as Record<string, string | null>;
        absolutizeHref(
          _mt,
          posixRelativeCurrentDir
        );
        mt = { ...mt, ..._mt }; // child metadata overrides parent metadata
      } catch {
        // ignore YAML parsing errors
      }
    }
  }

  // handle inline metadata
  const markdownContent = await resolveMarkdownFile(containingDirectory, markdownBaseName);
  if (markdownContent !== null) {
    mt.title = "Untitled"; // default title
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
    }
  }

  if (mt.csl) {
    let cslPath = mt.csl;
    if (path.isAbsolute(cslPath)) {
      cslPath = path.normalize(path.join(DOCUMENT_ROOT, mt.csl));
    } else {
      cslPath = path.join(containingDirectory, mt.csl);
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
      bibliographyPath = path.join(containingDirectory, mt.bibliography);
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
