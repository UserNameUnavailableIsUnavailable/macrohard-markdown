export type SeriesItem = {
  title: string;
  href: string;
  expanded?: boolean;
  items?: SeriesItem[];
}

export type Series = {
  back?: string; // 返回链接
  items: SeriesItem[] | undefined;
}
