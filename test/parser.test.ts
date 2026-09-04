import { describe, expect, it } from "vitest";
import { parseIntent } from "../src/lib/parser.js";

describe("parseIntent", () => {
  it("解析书名+作者+版本+扩展版+中文", () => {
    const q = "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要 extended 版，最好中文";
    const intent = parseIntent(q);
    expect(intent.title).toBe("物理学基础");
    expect(intent.author).toBeDefined();
    expect(intent.edition).toBe("12");
    expect(intent.variant).toContain("extended");
    expect(intent.language).toBe("zh");
    expect(intent.keywords.length).toBeGreaterThan(2);
  });

  it("解析纯书名查询", () => {
    const q = "找《深入理解计算机系统》";
    const intent = parseIntent(q);
    expect(intent.title).toBe("深入理解计算机系统");
  });

  it("解析英文 edition", () => {
    const q = "Principles of Physics 12th edition extended pdf";
    const intent = parseIntent(q);
    expect(intent.title).toContain("Principles of Physics");
    expect(intent.edition).toBe("12");
  });

  it("解析 PDF 格式偏好", () => {
    const q = "找《算法导论》 pdf 第3版";
    const intent = parseIntent(q);
    expect(intent.title).toBe("算法导论");
    expect(intent.format).toBe("pdf");
    expect(intent.edition).toBe("3");
  });
});
