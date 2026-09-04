/**
 * 搜索增强模块 — 核心类型定义
 *
 * 用于描述"找某类特定资料"的搜索请求与结果。
 * 目标场景示例：
 *   "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要 extended 版，最好中文"
 */

/** 资源合法性分类 */
export enum Legality {
  /** 正版可获取渠道（出版社、官方商店、图书馆等） */
  LEGAL = "legal",
  /** 开放获取 / 公版 / 作者授权免费资源 */
  OPEN = "open",
  /** 第三方转载 / 版权存疑（需谨慎使用） */
  UNKNOWN = "unknown",
  /** 疑似盗版 / 侵权资源（如实标注，不主动推荐） */
  PIRATED = "pirated",
}

/** 资源格式类型 */
export type FileFormat = "pdf" | "epub" | "mobi" | "azw3" | "djvu" | "txt" | "doc" | "docx" | "html" | "other";

/** 单个搜索结果条目 */
export interface SearchResult {
  /** 来源引擎名 */
  engine: string;
  /** 结果标题 */
  title: string;
  /** 结果 URL */
  url: string;
  /** 结果摘要 */
  snippet: string;
  /** 来源域名 */
  domain: string;
  /** 检索到的文件格式 */
  format: FileFormat | null;
  /** 版权合法性 */
  legality: Legality;
  /** 是否是文件直链 */
  isFile: boolean;
  /** 与查询的相关度评分 0-100 */
  score: number;
  /** 抓取页面深度 */
  depth: number;
  /** 该条结果命中哪些查询约束 */
  matched: string[];
}

/** 结构化的搜索意图 */
export interface SearchIntent {
  /** 书名 / 资料名称 */
  title: string;
  /** 作者 */
  author?: string;
  /** 版本 / 版次 */
  edition?: string;
  /** 译者 */
  translator?: string;
  /** 版本特殊说明（extended、扩展版、完整版等） */
  variant?: string;
  /** 期望语言 */
  language?: string;
  /** 期望格式 */
  format?: string;
  /** 原始查询 */
  raw: string;
  /** 用于搜索引擎的关键词组合 */
  keywords: string[];
}

/** 搜索增强引擎接口 */
export interface SearchEngine {
  name: string;
  /**
   * 执行搜索，返回原始结果。
   * @param query 搜索关键词
   * @param depth 搜索轮次 0=第一轮, 1=第二轮
   */
  search(query: string, depth?: number): Promise<SearchResult[]>;
}

/** 完整搜索响应 */
export interface SearchResponse {
  /** 结构化意图 */
  intent: SearchIntent;
  /** 查询的各个关键词组合 */
  queries: string[];
  /** 所有引擎的结果 */
  results: SearchResult[];
  /** 引擎使用状态 */
  engines: {
    name: string;
    ok: boolean;
    error?: string;
    count: number;
  }[];
  /** 元信息 */
  meta: {
    startedAt: string;
    elapsedMs: number;
    round: number;
  };
}
