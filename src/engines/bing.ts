/**
 * Bing 网页搜索引擎（HTML 解析，无需 API key）
 */

import { BaseEngine } from "./base.js";
import type { SearchResult } from "../types.js";

export class BingEngine extends BaseEngine {
  name = "bing";

  async search(query: string, _depth = 0): Promise<SearchResult[]> {
    const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}&setlang=zh-CN&cc=CN`;
    const html = await this.fetchText(url);
    return this.parseHtml(html, query);
  }

  private parseHtml(html: string, query: string): SearchResult[] {
    const results: SearchResult[] = [];

    // Bing 结果块：li class="b_algo"
    const blocks = html.split('<li class="b_algo"');
    if (blocks.length <= 1) return [];

    for (const block of blocks.slice(1)) {
      // 标题链接
      const titleRe = /<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/i;
      const tm = block.match(titleRe);
      if (!tm) continue;

      const url = this.cleanHref(tm[1]);
      const title = this.cleanText(tm[2]);
      if (!url.startsWith("http") || !title) continue;

      // 摘要
      const snippetRe = /<p[^>]*>(.*?)<\/p>/i;
      const sm = block.match(snippetRe);
      const snippet = sm ? this.cleanText(sm[1]) : "";

      results.push(this.makeResult(this.name, title, url, snippet, query));
    }

    return this.dedupe(results);
  }

  private cleanHref(href: string): string {
    if (href.startsWith("http")) return href;
    return "";
  }

  private cleanText(input: string): string {
    return input
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}
