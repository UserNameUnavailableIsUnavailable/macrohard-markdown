import YAML from "js-yaml";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, ViteDevServer } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";

// vite-plugin-html-fallback.js
import FS from "fs";
import PATH from "path";
import { assert } from "node:console";

import { IncomingMessage, ServerResponse } from "node:http";
import mime from "mime";
import { isAbsolute } from "node:path";

// 在 Shell 中设置 SERVER_ROOT 和 DOCUMENT_ROOT 环境变量来覆盖以下默认值：
let ServerRoot = PATH.normalize(PATH.dirname(__filename)); // 服务器根目录
let DocumentRoot = PATH.normalize(PATH.join(ServerRoot, "/public")); // 文档根目录

function getRelativePath(path: string) {
  if (PATH.isAbsolute(path)) {
    return PATH.relative(DocumentRoot, path);
  }
  return path;
}

function getAbsolutePath(path: string) {
  if (PATH.isAbsolute(path)) {
    const root = PATH.parse(path).root;
    return PATH.join(DocumentRoot, PATH.relative(root, path));
  } else {
    // 相对路径
    return PATH.join(DocumentRoot, path);
  }
}

function getParentPath(path: string) {
  if (PATH.normalize(path) === DocumentRoot) {
    return path;
  } else {
    return PATH.dirname(path);
  }
}

function isFile(path: string) {
  try {
    const stat = FS.statSync(path);
    return stat.isFile();
  } catch {
    return false;
  }
}

function isDirectory(path: string) {
  try {
    const stat = FS.statSync(path);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

const hrefFields = ["href", "footer", "csl", "bibliography", "logo", "homepage", "favicon", "back"];
// 处理对象中的 href 字段，将其从相对路径（如：`foo/bar.html`）改为绝对路径（`/rcd/foo/bar.html`）
function absolutizeHref(obj: unknown, rcd: string) {
  if (typeof obj === "object") {
    // 对象
    for (const key in obj) {
      const val = (obj as Record<string, string>)[key];
      if (hrefFields.includes(key) && typeof val === "string") {
        if (val.startsWith("/")) continue; // 以 / 开头的绝对路径
        if (/^[a-zA-Z]+:/.test(val)) continue; // 以 协议：开头的绝对 URL
        const absolute_href = `/${PATH.posix.join(rcd, val)}`;
        (obj as Record<string, string>)[key] = absolute_href;
      } else if (typeof val === "object" || Array.isArray(val)) {
        absolutizeHref(val, rcd);
      }
    }
  } else if (Array.isArray(obj)) {
    // 元组
    for (const item of obj) {
      if (typeof item === "object" || Array.isArray(item)) {
        absolutizeHref(item, rcd);
      }
    }
  } else {
    return;
  }
}

function fetchMarkdownSource(filePath: string): string {
  assert(filePath.endsWith(".html.metadata")); // 必须是对 json 的请求
  const rmdPath = filePath.replace(/\.html\.metadata$/, ".rmd"); // 用于获取 rmd 文件
  const qmdPath = filePath.replace(/\.html\.metadata$/, ".qmd"); // 用于获取 qmd 文件
  const mdPath = filePath.replace(/\.html\.metadata$/, ".md"); // 用于获取 md 文件
  const candidates = [rmdPath, qmdPath, mdPath];
  for (const path of candidates) {
    if (isFile(path)) {
      const content = FS.readFileSync(path, "utf-8");
      return content;
    }
  }
  return "";
}

function generateMetadata(filePath: string) {
  let mt: Record<string, string | null> = {
    "@context": "https://schema.org",
    "@type": "Markdown",
    "content": ""
  };
  const content = fetchMarkdownSource(filePath);
  if (!content) {
    mt.title = "404 Not Found";
  } else {
    mt.title = "Untitled"; // 默认标题
  }
  const match = content.match(/^\s*---([\s\S]*?)---\s*/);
  if (match) {
    const metadata_str = match[1].trim();
    mt.content = content.slice(match[0].length); // 去掉 YAML 元数据
    try {
      const metadata = YAML.load(metadata_str) as Record<string, string | null>;
      mt = { ...mt, ...metadata }; // 合并元数据
    } catch {
      // 解析失败，忽略
    }
  }
  // 当前查找路径（绝对）
  let acd = PATH.dirname(filePath);
  // 当前查找路径（相对）
  let rcd = PATH.relative(DocumentRoot, acd);
  while (true) {
    const metadata_path = PATH.join(acd, "metadata.yml");
    if (isFile(metadata_path)) {
      const raw = FS.readFileSync(metadata_path, "utf-8");
      const obj = YAML.load(raw) as object; // 解析为对象
      // 遍历所有的 href 字段，若是相对路径，则在其前面加上 /rcd/
      absolutizeHref(obj, rcd.replace(/\\/g, "/")); // Windows 平台下替换反斜线
      mt = { ...obj, ...mt }; // 目录越具体，元数据优先级越高
    }
    const parent = getParentPath(acd);
    if (acd === parent) break;
    else {
      acd = parent;
      rcd = PATH.relative(DocumentRoot, acd);
    }
  }
  if (mt.footer) {
    const footer_path = getAbsolutePath(mt.footer);
    if (isFile(footer_path)) {
      const footer = FS.readFileSync(footer_path, "utf-8");
      mt.footer = footer;
    } else {
      mt.footer = null;
    }
  }
  if (mt.csl) {
    let csl_path = mt.csl;
    if (PATH.isAbsolute(csl_path)) {
      csl_path = PATH.normalize(PATH.join(DocumentRoot, mt.csl));
    } else {
      csl_path = PATH.join(PATH.dirname(filePath), mt.csl);
    }
    if (isFile(csl_path)) {
      const csl = FS.readFileSync(csl_path, "utf-8");
      mt.csl = csl;
    } else {
      mt.csl = null;
    }
  }
  if (mt.bibliography) {
    let bibliography_path = mt.bibliography;
    if (PATH.isAbsolute(bibliography_path)) {
      bibliography_path = PATH.normalize(PATH.join(DocumentRoot, mt.bibliography));
    } else {
      bibliography_path = PATH.join(PATH.dirname(filePath), mt.bibliography);
    }
    if (isFile(bibliography_path)) {
      const bibliography = FS.readFileSync(bibliography_path, "utf-8");
      mt.bibliography = bibliography;
    } else {
      mt.bibliography = null;
    }
  }
  return mt;
}

function respondWithFile(requested_path: string, res: ServerResponse<IncomingMessage>) {
  FS.stat(requested_path, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("File not found");
      return;
    }
    const mime_type = mime.getType(requested_path) || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": mime_type,
      "Content-Length": stats.size,
    });
    FS.createReadStream(requested_path).pipe(res);
  });
}

function middleware() {
  return {
    name: "html-fallback",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || req.method !== "GET") {
          return next();
        }
        const url = new URL(`http://${process.env.HOST ?? "localhost"}${req.url}`);
        const decoded_path = decodeURIComponent(req.url ?? "");
        const requested_path = PATH.join(DocumentRoot, decoded_path);
        if (isDirectory(requested_path)) {
          // 对目录的请求重定向到对 index.html 的请求
          const redirect_path = PATH.posix.join(req.url, "index.html");
          url.pathname = redirect_path;
          res.writeHead(302, { Location: url.pathname + url.search }); // 重定向，同时保留参数
          return res.end();
        } else if (isFile(requested_path)) {
          // 请求的文件在 DOCUMENT_ROOT 下存在
          return respondWithFile(requested_path, res);
        } else if (requested_path.endsWith(".html")) {
          // 请求不存在的 HTML 文件
          // 读取 index.html 模板并返回
          const templatePath = PATH.join(ServerRoot, "index.html");
          if (!isFile(templatePath)) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            return res.end("Template not found");
          }
          const template = FS.readFileSync(templatePath, "utf-8");
          return res.end(template);
          // const doc = DOMParser.parse(template);
          // const scriptEl = new HTMLElement("script", {}, "");
          // scriptEl.setAttribute("type", "application/ld+json");
          // scriptEl.setAttribute("id", "__metadata__");
          // doc.querySelector("head")?.appendChild(scriptEl);
          // const json = generateMetadata(requested_path.replace(/\.html$/, ".json"));
          // const json_string = JSON.stringify(json); // 生成对应的 JSON-LD
          // scriptEl.textContent = json_string;
          // let title = doc.querySelector("head > title");
          // if (!title) {
          //   title = new HTMLElement("title", {}, "Macrohard");
          //   doc.querySelector("head")?.appendChild(title);
          // }
          // title.textContent = `${json.title} | Macrohard`;
          // const ret = doc.toString();
          // return res.end(ret);
        } else if (requested_path.endsWith(".html.metadata")) {
          // 请求某个 HTML 文件的元数据
          console.debug(`Generating metadata for ${requested_path}`);
          const json = generateMetadata(requested_path);
          res.writeHead(200, { "Content-Type": "application/ld+json" });
          return res.end(JSON.stringify(json));
        }
        return next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(() => {
  const cwd = process.cwd();
  ServerRoot = process.env.SERVER_ROOT ?? ServerRoot;
  ServerRoot = isAbsolute(ServerRoot)
    ? PATH.normalize(ServerRoot)
    : PATH.normalize(PATH.join(cwd, ServerRoot));
  DocumentRoot = process.env.DOCUMENT_ROOT ?? DocumentRoot;
  DocumentRoot = isAbsolute(DocumentRoot)
    ? PATH.normalize(DocumentRoot)
    : PATH.normalize(PATH.join(cwd, DocumentRoot));
  console.log(`ServerRoot: ${ServerRoot}`);
  console.log(`DocumentRoot: ${DocumentRoot}`);

  return {
    plugins: [vue(), vueDevTools(), middleware()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
