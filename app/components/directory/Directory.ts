export type DirectoryItem = {
    name?: string; // 项目名称
    type: "file" | "directory" | "link"; // 项目类型
    nameType: "text" | "html" | "markdown"; // 名称类型
    href?: string; // 链接
    items?: DirectoryItem[]; // 子项目
    expanded?: boolean; // 是否展开
};

export type Directory = DirectoryItem[]; // 目录项目列表
