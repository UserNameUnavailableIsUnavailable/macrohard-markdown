export type SidebarItem = {
  title: string;
  href: string;
  expanded?: boolean;
  children?: SidebarItem[];
}

export type Sidebar = {
  children: SidebarItem[] | undefined;
}
