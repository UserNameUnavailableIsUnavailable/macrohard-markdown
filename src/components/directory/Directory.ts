export type DirectoryItem = {
  name: string; // 项目名称
  isNameHtml?: boolean; // 名称是否为 HTML
  href: string; // 链接
  children?: DirectoryItem[]; // 子项目
  expanded?: boolean; // 是否展开
};

export type Directory = DirectoryItem[]; // 目录
