/**
 * 搜索增强核心引擎
 *
 * 编排多轮搜索：
 * - Round 1: 用基础关键词查询各引擎，找出文件资源
 * - Round 2: 如果第一轮没找到足够文件资源，扩展关键词再搜一轮
 * - 结果汇总 + 排序 + 标注
 */

import { multiSearch, getDefaultEngines } from "../engines/index.js";
import { parseIntent } from "./parser.js";
import { guessFormat, classifyDomain } from "./domain.js";
import { Legality, type SearchEngine, type SearchIntent, type SearchResult, type SearchResponse } from "../types.js";

export interface EnhanceOptions {
  /** 引擎列表，不传则用默认 */
  engines?: SearchEngine[];
  /** 单引擎每轮最大结果数 */
  maxPerEngine?: number;
  /** 是否启用第二轮 */
  allowSecondRound?: boolean;
  /** 日志回调 */
  onLog?: (msg: string) => void;
}

/** 判断一个结果是否属于"文件资源" */
export function isFileLike(r: SearchResult): boolean {
  return r.isFile || /\.(pdf|epub|mobi|azw3|djvu)(\?|$)/i.test(r.url);
}

/** 判断是否命中核心约束（书名相关） */
function hitCore(query: string, result: SearchResult): boolean {
  // 提取书名核心词（书名号内的书名，或查询中的关键术语）
  const bracket = query.match(/《([^》]+)》/);
  const coreWords = bracket
    ? bracket[1].split(/\s+/).filter((w) => w.length >= 2)
    : [];

  // 把查询中的书名外关键词也考虑
  const qLower = query.toLowerCase();
  const titleLower = `${result.title} ${result.snippet}`.toLowerCase();

  if (coreWords.length > 0) {
    return coreWords.some((w) => titleLower.includes(w.toLowerCase()));
  }

  // 没有书名号时，用标题关键词的匹配度判断
  const title = qLower.replace(/我|想|要|找|本|电子书|电子版|下载|最好|求/g, " ").trim();
  const words = title.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length === 0) return true;
  const hitCount = words.filter((w) => titleLower.includes(w)).length;
  return hitCount / words.length >= 0.3; // 至少命中 30% 的词
}

/** 执行搜索增强流程 */
export async function enhanceSearch(
  rawQuery: string,
  opts: EnhanceOptions = {},
): Promise<SearchResponse> {
  const engines = opts.engines ?? getDefaultEngines();
  const onLog = opts.onLog ?? (() => {});
  const startedAt = new Date().toISOString();
  const startTime = Date.now();

  // Step 1: 解析意图
  const intent = parseIntent(rawQuery);
  onLog(`📋 解析意图: 书名="${intent.title}"` + 
    (intent.author ? `, 作者="${intent.author}"` : "") +
    (intent.edition ? `, 第${intent.edition}版` : "") +
    (intent.variant ? `, 变体="${intent.variant}"` : "") +
    (intent.language ? `, 语言="${intent.language === "zh" ? "中文" : "英文"}"` : ""));

  // Step 2: Round 1 搜索（用主要关键词）
  const allResults: SearchResult[] = [];
  const engineStates: SearchResponse["engines"] = [];
  const maxPerEngine = opts.maxPerEngine ?? 10;

  // 第1轮查询词选择
  const primaryQueries = buildPrimaryQueries(intent);
  onLog(`🔍 第一轮搜索 (${primaryQueries.length} 组关键词): ${primaryQueries[0]}`);

  for (const [qi, q] of primaryQueries.slice(0, 2).entries()) {
    onLog(`  → 搜索 "${q}" ...`);
    const { results, engines: states } = await multiSearch(engines, q, 0);

    for (const s of states) {
      if (!engineStates.some((es) => es.name === s.name && es.count > 0)) {
        engineStates.push(s);
      }
    }

    // 截断并合并
    const dedupeUrls = new Set(allResults.map((r) => r.url));
    const capped = results
      .filter((r) => !dedupeUrls.has(r.url))
      .slice(0, maxPerEngine * engines.length);
    allResults.push(...capped);

    onLog(`    → 获得 ${capped.length} 条结果`);
    if (qi === 0 && countFileLike(allResults) >= 5) break; // 够了就不用第二组
  }

  // Step 3: 评估是否需要第二轮
  const fileResults = allResults.filter(isFileLike);
  const hitFileResults = fileResults.filter((r) => hitCore(rawQuery, r));
  let round = 1;

  // 如果文件资源命中不足（< 3条），进行第二轮
  if (opts.allowSecondRound !== false && hitFileResults.length < 3) {
    round = 2;
    onLog(`🔄 文件命中不足(${hitFileResults.length}条)，进入第二轮搜索...`);

    const secondaryQueries = buildSecondaryQueries(intent);
    for (const q of secondaryQueries.slice(0, 3)) {
      onLog(`  → 搜索 "${q}" ...`);
      const { results, engines: states } = await multiSearch(engines, q, 1);

      for (const s of states) {
        if (!engineStates.some((es) => es.name === s.name && es.count > 0)) {
          engineStates.push(s);
        }
      }

      const dedupeUrls = new Set(allResults.map((r) => r.url));
      const capped = results
        .filter((r) => !dedupeUrls.has(r.url))
        .slice(0, maxPerEngine * engines.length);
      allResults.push(...capped);

      const newFiles = capped.filter(isFileLike);
      if (newFiles.length >= 3) break; // 第二轮拿到足够文件就停
    }
  }

  // Step 4: 排序 & 标注
  const finalResults = sortAndRank(allResults, intent);

  const elapsedMs = Date.now() - startTime;
  const resp: SearchResponse = {
    intent,
    queries: [...buildPrimaryQueries(intent), ...buildSecondaryQueries(intent)].slice(0, 6),
    results: finalResults,
    engines: engineStates,
    meta: { startedAt, elapsedMs, round },
  };

  return resp;
}

/** 构造第一轮搜索关键词（高精度组合） */
function buildPrimaryQueries(intent: SearchIntent): string[] {
  const q: string[] = [];
  const title = intent.title;

  if (!title) return q;

  // 书名 + 关键约束
  const parts = [title];
  if (intent.author) parts.push(intent.author);
  if (intent.edition) parts.push(`第${intent.edition}版`);
  if (intent.variant) parts.push(intent.variant);

  // 主查询 1
  q.push(parts.join(" "));

  // 下载意图补充
  q.push(`${parts.join(" ")} 电子书 pdf download`);

  return q;
}

/** 构造第二轮搜索关键词（放宽条件或换语言） */
function buildSecondaryQueries(intent: SearchIntent): string[] {
  const q: string[] = [];
  const title = intent.title;

  if (!title) return q;

  // 去掉 variant 等附加约束，用更基础关键词
  const base = [title];
  if (intent.author) base.push(intent.author);

  // 换语言搜
  if (intent.language === "zh") {
    q.push(`${base.join(" ")} ${intent.language === "zh" ? "" : ""}`.trim());
    q.push(`${base.join(" ")} pdf`);
    q.push(`${base.join(" ")} english`);
  } else {
    q.push(`${base.join(" ")} 中文`);
    q.push(`${base.join(" ")} 下载`);
  }

  if (intent.edition) {
    q.push(`${base.join(" ")} ${intent.edition}th edition`);
  }

  return q.filter(Boolean);
}

/** 统计文件类结果数量 */
function countFileLike(results: SearchResult[]): number {
  return results.filter(isFileLike).length;
}

/** 综合排序：文件直链优先、命中多的优先、合法来源偏置 */
function sortAndRank(results: SearchResult[], intent: SearchIntent): SearchResult[] {
  const scored = results.map((r) => {
    let score = r.score;

    // 文件直链加分
    if (isFileLike(r)) score += 30;

    // 命中书名核心加分
    const lower = `${r.title} ${r.snippet}`.toLowerCase();
    const titleLower = intent.title.toLowerCase();
    if (titleLower && lower.includes(titleLower)) score += 25;

    // 版本命中加分
    if (intent.edition && lower.includes(`第${intent.edition}版`)) score += 15;
    if (intent.edition && lower.includes(`${intent.edition}th`)) score += 15;

    // extended/变体加分
    if (intent.variant && lower.includes(intent.variant)) score += 15;

    // 来源可信度（合法 > 开放 > 未知 > 盗版，但盗版不扣到0，仍然搜到）
    if (r.legality === Legality.LEGAL) score += 10;
    else if (r.legality === Legality.OPEN) score += 8;
    else if (r.legality === Legality.PIRATED) score += 2; // 能搜到但低分

    return { ...r, score: Math.min(100, score) };
  });

  return scored
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
}

/** 按合法性分类统计 */
export function summarize(results: SearchResult[]): Record<string, number> {
  const summary: Record<string, number> = {};
  for (const r of results) {
    summary[r.legality] = (summary[r.legality] ?? 0) + 1;
  }
  return summary;
}
