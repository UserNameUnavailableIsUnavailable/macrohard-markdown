import FS from "fs";
import PATH from "path";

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

function exists(path: string) {
  return FS.existsSync(path);
}

export type RequestPath = string;
export type LocalPath = string;
export type ServerPath = LocalPath;
export type DocumentPath = LocalPath;

export class Filesystem {
  private serverRoot: string;
  private documentRoot: string;
  constructor(init: {
    serverRoot: LocalPath,
    documentRoot: LocalPath
  }) {
    this.serverRoot = init.serverRoot;
    this.documentRoot = init.documentRoot;
    // 转换为绝对路径
    if (!PATH.isAbsolute(this.serverRoot)) {
      throw new Error("Server root must be an absolute path.");
    }
    if (!PATH.isAbsolute(this.documentRoot)) {
      throw new Error("Document root must be an absolute path.");
    }
    // 规范化路径
    this.serverRoot = PATH.normalize(this.serverRoot);
    this.documentRoot = PATH.normalize(this.documentRoot);
  }
  public documentPathParent(path: DocumentPath) {
    const normalizedPath = PATH.normalize(path);
    if (!normalizedPath.startsWith(this.documentRoot)) {
      throw new Error("Path must be within the document root.");
    }
    return PATH.dirname(normalizedPath) as DocumentPath;
  }
  public serverPathParent(path: ServerPath) {
    const normalizedPath = PATH.normalize(path);
    if (!normalizedPath.startsWith(this.serverRoot)) {
      throw new Error("Path must be within the server root.");
    }
    return PATH.dirname(normalizedPath) as ServerPath;
  }
  // 将请求路径映射到文档目录
  public requestPathToDocumentPath(path: RequestPath) {
    const parts = path.split("/").filter(part => part.length > 0);
    const docPath = this.documentRoot + PATH.sep + parts.join(PATH.sep);
    // 检查路径是否存在
    if (!exists(docPath)) {
      return null;
    }
    return docPath as DocumentPath;
  }
  // 将请求路径映射到服务器目录
  public requestPathToServerPath(path: RequestPath) {
    const parts = path.split("/").filter(part => part.length > 0);
    const serverPath = this.serverRoot + PATH.sep + parts.join(PATH.sep);
    // 检查路径是否存在
    if (!exists(serverPath)) {
      return null;
    }
    return serverPath as ServerPath;
  }
  // 查找指定 HTML 文件对应的 Markdown 源文件
  public findMarkdownSource(path: RequestPath) {
    const candidates = [
      path.replace(/\.html$/i, ".qmd"),
      path.replace(/\.html$/i, ".rmd"),
      path.replace(/\.html$/i, ".md"),
    ];
    for (const candidate of candidates) {
      const docPath = this.requestPathToDocumentPath(candidate);
      if (docPath && isFile(docPath)) {
        return docPath as DocumentPath;
      }
    }
    return null;
  }
};
