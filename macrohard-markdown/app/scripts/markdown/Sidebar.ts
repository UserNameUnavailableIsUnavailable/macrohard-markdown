export type SidebarItem = {
  title: string;
  href: string;
  expanded?: boolean;
  children?: SidebarItem[];
}

export type Sidebar = {
  back?: string; // 返回链接
  children: SidebarItem[] | undefined;
}
