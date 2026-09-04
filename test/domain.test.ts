import { describe, expect, it } from "vitest";
import { classifyDomain, guessFormat, extractDomain, FORMAT_LABELS, LEGALITY_LABELS } from "../src/lib/domain.js";
import { Legality } from "../src/types.js";

describe("classifyDomain", () => {
  it("识别正版来源", () => {
    expect(classifyDomain("www.amazon.com")).toBe(Legality.LEGAL);
    expect(classifyDomain("www.wiley.com")).toBe(Legality.LEGAL);
    expect(classifyDomain("edu.cn")).toBe(Legality.LEGAL);
    expect(classifyDomain("book.douban.com")).toBe(Legality.LEGAL);
  });

  it("识别开放获取", () => {
    expect(classifyDomain("www.gutenberg.org")).toBe(Legality.OPEN);
    expect(classifyDomain("openlibrary.org")).toBe(Legality.OPEN);
    expect(classifyDomain("archive.org")).toBe(Legality.OPEN);
  });

  it("识别版权存疑来源", () => {
    expect(classifyDomain("z-lib.org")).toBe(Legality.PIRATED);
    expect(classifyDomain("libgen.is")).toBe(Legality.PIRATED);
    expect(classifyDomain("b-ok.cc")).toBe(Legality.PIRATED);
  });

  it("未知来源返回 UNKNOWN", () => {
    expect(classifyDomain("some-random-site.com")).toBe(Legality.UNKNOWN);
  });
});

describe("guessFormat", () => {
  it("识别文件格式", () => {
    expect(guessFormat("https://example.com/book.pdf")).toBe("pdf");
    expect(guessFormat("https://example.com/book.epub")).toBe("epub");
    expect(guessFormat("https://example.com/book.azw3?token=1")).toBe("azw3");
    expect(guessFormat("https://example.com/page.html")).toBe("html");
    expect(guessFormat("https://example.com/page")).toBeNull();
  });
});

describe("extractDomain", () => {
  it("提取域名", () => {
    expect(extractDomain("https://www.example.com/book")).toBe("www.example.com");
    expect(extractDomain("https://libgen.is/detail")).toBe("libgen.is");
    expect(extractDomain("invalid")).toBe("");
  });
});

describe("labels", () => {
  it("标签表存在", () => {
    expect(FORMAT_LABELS.pdf).toBe("PDF");
    expect(LEGALITY_LABELS[Legality.LEGAL]).toContain("正版");
    expect(LEGALITY_LABELS[Legality.PIRATED]).toContain("版权存疑");
  });
});
