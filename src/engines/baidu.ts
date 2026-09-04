/**
 * 百度搜索引擎（HTML 解析）
 * 用于中文查询时的补充引擎
 */

import { BaseEngine } from "./base.js";
import type { SearchResult } from "../types.js";

export class BaiduEngine extends BaseEngine {
  name = "baidu";

  async search(query: string, _depth = 0): Promise<SearchResult[]> {
    const url = `https://www.baidu.com/s?wd=${encodeURIComponent(query)}`;
    const html = await this.fetchText(url);
    return this.parseHtml(html, query);
  }

  private parseHtml(html: string, query: string): SearchResult[] {
    const results: SearchResult[] = [];

    // Baidu 结果块结构较复杂，用 h3 标题链接方式提取
    // Baidu 的 URL 是重定向的
    const titleRe = /<h3[^>]*>[\s\S]*?<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>[\s\S]*?<\/h3>/gi;
    const snippetRe = /<span class="content-right_8Zs40">(.*?)<\/span>/gi;

    const snippets: string[] = [];
    let sm: RegExpExecArray | null;
    while ((sm = snippetRe.exec(html)) !== null) {
      snippets.push(this.cleanText(sm[1]));
    }

    let tm: RegExpExecArray | null;
    let i = 0;
    while ((tm = titleRe.exec(html)) !== null && i < 20) {
      const rawUrl = tm[1];
      const title = this.cleanText(tm[2]);

      // 百度重定向
      let realUrl = rawUrl;
      if (rawUrl.includes("baidu.com/link?")) {
        realUrl = rawUrl; // 需要额外解析，MVP 阶段直接保留
      }
      if (!realUrl.startsWith("http")) continue;

      const snippet = snippets[i] ?? "";
      results.push(this.makeResult(this.name, title, realUrl, snippet, query));
      i++;
    }

    return this.dedupe(results);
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
