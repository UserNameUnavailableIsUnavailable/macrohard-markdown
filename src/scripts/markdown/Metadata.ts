import { type Sidebar } from "./Sidebar";

export type Metadata = {
  website: {
    name: string, // 网站名称
    description?: string | null, // 网站描述
    homepage?: string | null, // 网站 URL
    favicon?: string | null, // 网站图标
  }
  format: "html" | "revealjs", // 格式类型
  title: string, // 标题
  author?: string | string[] | null, // 作者
  date?: string | null, // 日期
  institute?: string | string[] | null, // 机构
  content: string, // 主题内容
  sidebar?: Sidebar, // 边栏导航
  footer?: string // 页脚
  additional?: string[] | null // 附加信息
  logo?: string | null
  bibliography?: string | null // 参考文献
  bibliography_url?: string | null // 参考文献的 URL
  csl: string | null // 引用样式
  csl_url?: string | null // 引用样式的 URL
};

