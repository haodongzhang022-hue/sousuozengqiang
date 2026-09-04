/**
 * sousuozengqiang — 搜索增强模块
 *
 * 主入口，导出核心 API。
 */

export { enhanceSearch, summarize, isFileLike } from "./lib/enhancer.js";
export { parseIntent, hasChinese } from "./lib/parser.js";
export { formatResponse, formatBrief } from "./lib/formatter.js";
export { classifyDomain, guessFormat, extractDomain } from "./lib/domain.js";
export { DuckDuckGoEngine, BingEngine, BaiduEngine, getDefaultEngines, multiSearch } from "./engines/index.js";

// 类型导出
export type {
  SearchIntent, SearchResult, SearchResponse,
  SearchEngine, FileFormat,
} from "./types.js";
export { Legality } from "./types.js";
