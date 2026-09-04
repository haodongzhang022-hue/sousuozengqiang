/**
 * DuckDuckGo HTML 搜索引擎
 *
 * 无需 API key，直接请求 https://html.duckduckgo.com/html/
 * 用 POST 或 GET 提交查询，解析结果 HTML。
 */

import { BaseEngine } from "./base.js";
import type { SearchResult } from "../types.js";

interface RawResult {
  title: string;
  url: string;
  snippet: string;
}

export class DuckDuckGoEngine extends BaseEngine {
  name = "duckduckgo";

  async search(query: string, _depth = 0): Promise<SearchResult[]> {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=cn-zh`;
    const html = await this.fetchText(url);
    return this.parseHtml(html, query);
  }

  private parseHtml(html: string, query: string): SearchResult[] {
    const results: SearchResult[] = [];

    // 用简单正则解析 result 块
    // DuckDuckGo html 版本的结果结构比较稳定
    const resultBlocks = html.split('class="result"').slice(1);
    // 正则匹配结果元素
    const resultRe = /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>(.*?)<\/a>/gi;
    const m = resultRe.exec(html);

    // DDG HTML 版把 URL 隐藏在 redirect 链接中
    const linkRe = /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g;
    const snippetRe = /<a[^>]*class="result__snippet"[^>]*>(.*?)<\/a>/g;
    const urlRe = /uddg=([^&"]+)/;

    let linkMatch: RegExpExecArray | null;
    const snippets: string[] = [];
    let snMatch: RegExpExecArray | null;
    while ((snMatch = snippetRe.exec(html)) !== null) {
      snippets.push(this.cleanText(snMatch[1]));
    }

    let i = 0;
    while ((linkMatch = linkRe.exec(html)) !== null && i < 20) {
      const rawHref = linkMatch[1];
      const title = this.cleanText(linkMatch[2]);
      if (!rawHref || !title) continue;

      // DDG 重定向URL中实际目标在 uddg= 参数中
      let realUrl = rawHref;
      if (rawHref.includes("duckduckgo.com/l/?uddg=")) {
        const uddg = rawHref.match(urlRe);
        if (uddg) {
          try {
            realUrl = decodeURIComponent(uddg[1]);
          } catch {
            realUrl = uddg[1];
          }
        }
      }

      if (!realUrl.startsWith("http")) continue;

      const snippet = snippets[i] ?? "";
      results.push(
        this.makeResult(this.name, title, realUrl, snippet, query),
      );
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
