/**
 * 搜索引擎基类 — 封装 fetch + HTML 解析
 *
 * 不依赖 API key，直接抓取搜索引擎结果页面并解析。
 * MVP 阶段支持 DuckDuckGo + Bing + Baidu。
 */

import { extractDomain, guessFormat, classifyDomain } from "../lib/domain.js";
import type { SearchEngine, SearchResult } from "../types.js";

/** 基础配置 */
export interface EngineOptions {
  /** 超时时间 ms */
  timeout?: number;
  /** User-Agent */
  userAgent?: string;
}

export const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/**
 * 基础搜索引擎：负责构造请求、超时控制、HTML 解析与去重
 */
export abstract class BaseEngine implements SearchEngine {
  abstract name: string;

  protected timeout: number;
  protected ua: string;

  constructor(opts: EngineOptions = {}) {
    this.timeout = opts.timeout ?? 10_000;
    this.ua = opts.userAgent ?? DEFAULT_UA;
  }

  /** 由子类实现的搜索方法 */
  abstract search(query: string, depth?: number): Promise<SearchResult[]>;

  /** 发送 HTTP GET 请求，带超时 */
  protected async fetchText(url: string): Promise<string> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeout);
    try {
      const resp = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          "User-Agent": this.ua,
          "Accept": "text/html,application/xhtml+xml",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
        redirect: "follow",
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.text();
    } finally {
      clearTimeout(timer);
    }
  }

  /** 解析一个链接，生成 SearchResult 条目 */
  protected makeResult(
    engine: string,
    title: string,
    url: string,
    snippet: string,
    query: string,
    depth = 0,
  ): SearchResult {
    const domain = extractDomain(url);
    const format = guessFormat(url);
    const legality = classifyDomain(domain);
    const isFile = format !== null;

    // 简单打分：标题+摘要匹配关键词越多分数越高
    let score = 0;
    const lowerTitle = `${title} ${snippet}`.toLowerCase();
    const qWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    for (const w of qWords) {
      if (lowerTitle.includes(w)) score += 20;
    }
    if (isFile) score += 25;
    if (domain.length > 0) score += 5;
    score = Math.min(100, score);

    return {
      engine,
      title: title.trim(),
      url,
      snippet: snippet.trim(),
      domain,
      format,
      legality,
      isFile,
      score,
      depth,
      matched: qWords.filter((w) => lowerTitle.includes(w)),
    };
  }

  /** 去重（同 URL 保留第一个） */
  protected dedupe(results: SearchResult[]): SearchResult[] {
    const seen = new Set<string>();
    return results.filter((r) => {
      const key = r.url.replace(/^https?:\/\//, "").split("#")[0];
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}
