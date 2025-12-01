import { type Sidebar } from "./Sidebar";

export type Metadata = {
  cdn: string; // CDN 根 URL
  website?: {
    name: string, // 网站名称
    description?: string | null, // 网站描述
    homepage?: string | null, // 网站 URL
    logo?: string | null, // 网站图标
  },
  revealjs?: {
    background?: string | null, // 幻灯片背景
    brand?: string | null, // 徽标
  },
  base?: string | null, // 基础 URL，由后端服务器设置。设置后，将在 HTML 头部添加 <base> 标签，并将值设为 ${window.location.origin}/${base}。
  ["footnotes-location"]?: string | null, // 存放脚注的容器，若不指定则脚注的定义将被隐藏
  ["bibliography-location"]?: string | null, // 存放参考文献的容器，若不指定则参考文献的定义将被隐藏
  format: "html" | "revealjs", // 输出格式
  title: string, // 标题
  ["title-numbering"]?: boolean | null, // 是否为标题启用自动编号
  author?: string | string[] | null, // 作者
  date?: string | null, // 日期
  institute?: string | string[] | null, // 机构
  content: string, // 主题内容
  sidebar?: Sidebar, // 边栏导航
  footer?: string // 页脚
  additional?: string[] | null // 附加信息
  favicon?: string | null, // 站点图标
  bibliography?: string | null // 参考文献
  csl: string | null // 引用样式
};
