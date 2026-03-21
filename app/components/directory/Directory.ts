export type DirectoryItem = {
  name?: string; // 项目名称
  nameType: "text" | "html" | "markdown"; // 名称类型
  href?: string; // 链接
  children?: DirectoryItem[]; // 子项目
  expanded?: boolean; // 是否展开
};

export type Directory = DirectoryItem[]; // 目录项目列表
