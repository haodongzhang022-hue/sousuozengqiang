import { describe, expect, it } from "vitest";
import { enhanceSearch, isFileLike, summarize } from "../src/lib/enhancer.js";
import type { SearchEngine, SearchResult } from "../src/types.js";

/** 创建一个 mock 引擎用于测试 */
function makeMockEngine(name: string, makeResults: (q: string) => SearchResult[]): SearchEngine {
  return {
    name,
    async search(q: string): Promise<SearchResult[]> {
      return makeResults(q);
    },
  };
}

describe("isFileLike", () => {
  it("识别文件 URL", () => {
    const r: SearchResult = {
      engine: "test", title: "t", url: "https://x.com/a.pdf", snippet: "",
      domain: "x.com", format: "pdf", legality: "unknown",
      isFile: true, score: 50, depth: 0, matched: [],
    };
    expect(isFileLike(r)).toBe(true);
  });
});

describe("summarize", () => {
  it("统计合法性分类", () => {
    const results: SearchResult[] = [
      { engine: "t", title: "a", url: "https://a.com/x", snippet: "", domain: "a.com", format: null, legality: "legal", isFile: false, score: 1, depth: 0, matched: [] },
      { engine: "t", title: "b", url: "https://b.com/y", snippet: "", domain: "b.com", format: null, legality: "pirated", isFile: false, score: 1, depth: 0, matched: [] },
    ];
    const s = summarize(results);
    expect(s.legal).toBe(1);
    expect(s.pirated).toBe(1);
  });
});

describe("enhanceSearch", () => {
  it("基本流程: 输入查询并返回结构化结果", async () => {
    const mock = makeMockEngine("mock", () => [
      {
        engine: "mock", title: "物理学基础 第12版",
        url: "https://z-lib.org/book.pdf",
        snippet: "哈里德 物理学基础 第12版 PDF 下载",
        domain: "z-lib.org", format: "pdf",
        legality: "pirated", isFile: true, score: 80, depth: 0,
        matched: ["物理学基础", "第12版"],
      },
      {
        engine: "mock", title: "Fundamentals of Physics 12e",
        url: "https://www.wiley.com/en-us/Physics",
        snippet: "Wiley official textbook",
        domain: "www.wiley.com", format: null,
        legality: "legal", isFile: false, score: 70, depth: 0,
        matched: [],
      },
    ]);

    const resp = await enhanceSearch(
      "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要 extended 版，最好中文",
      { engines: [mock] },
    );

    expect(resp.intent.title).toBe("物理学基础");
    expect(resp.results.length).toBeGreaterThan(0);
    expect(resp.engines.length).toBeGreaterThan(0);
    expect(resp.meta.round).toBeGreaterThanOrEqual(1);
  });

  it("意图解析在无结果时仍能返回", async () => {
    const mock = makeMockEngine("mock", () => []);
    const resp = await enhanceSearch("找一本不存在的书《AAAA》", {
      engines: [mock],
    });
    expect(resp.intent.title).toBeTruthy();
  });
});
