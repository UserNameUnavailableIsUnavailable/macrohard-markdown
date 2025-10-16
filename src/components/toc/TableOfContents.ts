export type TableOfContentsItem = {
  name: string; // 名称
  nameType: 'text' | 'html' | 'markdown'; // 名称类型
  level: number; // 标题级别
  el: HTMLElement; // 对应的 HTML 元素
};

export type TableOfContents = TableOfContentsItem[];
