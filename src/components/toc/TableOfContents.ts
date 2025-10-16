export type TableOfContentsItem = {
  name: string; // 名称
  isNameHtml: boolean; // 名称是否为 HTML
  level: number; // 标题级别
  href: string; // 标题的锚点链接
};

export type TableOfContents = TableOfContentsItem[];
