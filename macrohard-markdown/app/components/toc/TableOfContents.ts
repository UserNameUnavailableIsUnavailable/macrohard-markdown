export type TableOfContentsItem = {
  level: number; // 标题级别
  html: string; // 内嵌的 HTML
  target: HTMLElement | string; // 目标元素或其 ID
};

export type TableOfContents = TableOfContentsItem[];
