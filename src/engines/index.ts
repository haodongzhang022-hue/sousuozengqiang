/**
 * 搜索引擎注册与统一调用
 */

import { DuckDuckGoEngine } from "./duckduckgo.js";
import { BingEngine } from "./bing.js";
import { BaiduEngine } from "./baidu.js";
import { BaseEngine } from "./base.js";
import type { SearchEngine, SearchResult } from "../types.js";

export { BaseEngine, DuckDuckGoEngine, BingEngine, BaiduEngine };

/** 获取默认引擎列表 */
export function getDefaultEngines(): SearchEngine[] {
  return [new DuckDuckGoEngine(), new BingEngine(), new BaiduEngine()];
}

/** 批量搜索，容忍部分引擎失败 */
export async function multiSearch(
  engines: SearchEngine[],
  query: string,
  depth = 0,
): Promise<{
  results: SearchResult[];
  engines: { name: string; ok: boolean; error?: string; count: number }[];
}> {
  const results: SearchResult[] = [];
  const engineStates: { name: string; ok: boolean; error?: string; count: number }[] = [];

  // 并发搜索各引擎
  const tasks = engines.map(async (engine) => {
    try {
      const r = await engine.search(query, depth);
      results.push(...r);
      engineStates.push({ name: engine.name, ok: true, count: r.length });
    } catch (err) {
      engineStates.push({
        name: engine.name,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        count: 0,
      });
    }
  });

  await Promise.all(tasks);
  return { results, engines: engineStates };
}
