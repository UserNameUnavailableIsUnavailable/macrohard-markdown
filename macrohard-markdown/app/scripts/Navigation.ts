export type Navigation = {
  left: NavigationItem[];
  right: NavigationItem[];
};

export type NavigationItem = {
  content: string;
  items?: NavigationItem[];
};
