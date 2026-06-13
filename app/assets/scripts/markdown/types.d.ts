export type Item = {
  title: string;
  href: string;
  expanded?: boolean;
  items?: Item[];
  type?: "file" | "directory" | "link";
}

export type Tree = {
  back?: string; // 返回链接
  items: Item[] | undefined;
}

type SlideNumber =
  "c/t" | // slide number / total slides (default)
  "c"   | // total slides only
  "h/v" | // horizontal / vertical slides
  "h.v"; // horizontal.vertical slides

export type Metadata = {
  format: "html" | "revealjs", // 输出格式
  title?: string | null, // 标题
  cdn: string; // CDN 根 URL
  website?: {
    name?: string, // 网站名称
    description?: string | null, // 网站描述
    homepage?: string | null, // 网站 URL
    logo?: string | null, // 网站图标
  },
  revealjs?: {
    background?: string | null, // 幻灯片背景
    brand?: string | null, // 徽标
    ["slide-number"]?: boolean | SlideNumber | null, // 幻灯片页码格式
  },
  ["footnote-container"]?: string | null, // 存放脚注的容器，若不指定则脚注的定义将被隐藏
  ["reference-container"]?: string | null, // 存放参考文献的容器，若不指定则参考文献的定义将被隐藏
  ["title-numbering"]?: boolean | null, // 是否为标题启用自动编号
  author?: string | string[] | null, // 作者
  date?: string | null, // 日期
  institute?: string | string[] | null, // 机构
  content: string, // 主题内容
  tree?: Tree, // 边栏导航
  footer?: string // 页脚
  additional?: string[] | null // 附加信息
  favicon?: string | null, // 站点图标
  bibliography?: string | null // 参考文献
  csl?: string | null // 引用样式
  ["font-size"]?: string | null // 字体大小
    __reserved__: {
    // the document path is ambiguous, e.g., www.example.com/foo
    // it can be either www.example.com/foo.md or www.example.com/foo/index.md, and we have to check the filesystem to determine which one is correct
    // this will affect how relative links are resolved, e.g.,
    // if the path resolves to www.example.com/foo.md, then a relative link like ![image](./image.png) will resolve to www.example.com/image.png
    // if the path resolves to www.example.com/foo/index.md, then the same relative link will resolve to www.example.com/foo/image.png
    // we store the result of this check in __reserved__.isDirectory so that it can be used later when resolving links
    isDirectory?: boolean, // the base path of the document, e.g., /foo
    status: number // HTTP status code, e.g., 200 for success, 404 for not found
  }
};

