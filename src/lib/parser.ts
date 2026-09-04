/**
 * 自然语言查询 → 结构化意图解析器
 *
 * 目标：把类似
 *   "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要 extended 版，最好中文"
 * 解析为结构化 SearchIntent。
 */

import type { SearchIntent } from "../types.js";

/** 常见版本词 */
const EDITION_PATTERNS = [
  // 第12版
  /第\s*([0-9一二三四五六七八九十]+)\s*(?:版|版次)/i,
  // 12th edition
  /([0-9]+)\s*(?:th|st|nd|rd)?\s*(?:edition|ed\.?|版)/i,
  // edition 12 / edition12
  /(?:edition|ed)\.?\s*([0-9]+)/i,
];

/** 版本特殊说明词 */
const VARIANT_RE = /(extended|扩展版|拓展版|完整版|global\s*edition|annotated|illustrated)/i;

/** 语言词 */
const LANGUAGE_RE = /(中文|汉语|简体中文|繁体中文|中译|中文版|english|英文|日文|日语|韩文|韩语)/i;

/** 格式词 */
const FORMAT_RE = /(pdf|epub|mobi|azw3|djvu|txt)/i;

/** 提取书名（书名号内优先） */
function extractTitle(raw: string): string {
  // 书名号内
  const bracket = raw.match(/《([^》]+)》/);
  if (bracket) return bracket[1].trim();

  // 尝试从去掉其他约束的文本中提取核心名词
  return raw
    .replace(/我需要|我想要|我要|帮我|给我|找一?本|找到|求|请帮我/g, " ")
    .replace(/的电(子|子版|子书)|的(书|电子书|电子版)|电子书|电子版/g, " ")
    .replace(/书籍/g, " ")
    .replace(/,|，|。|;|；/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 检测查询是否包含中文 */
export function hasChinese(query: string): boolean {
  return /[\u4e00-\u9fff]/.test(query);
}

/** 中文数字转阿拉伯数字 */
function cnNum(s: string): string {
  const map: Record<string, string> = {
    "一": "1", "二": "2", "三": "3", "四": "4", "五": "5",
    "六": "6", "七": "7", "八": "8", "九": "9", "十": "10",
    "十一": "11", "十二": "12", "二十": "20",
  };
  return map[s] ?? s;
}

/** 解析作者 */
function extractAuthor(raw: string): string | undefined {
  // 移除书名号内的内容
  const outside = raw.replace(/《[^》]+》/g, " ");
  const authorPatterns = [
    // 中文作者名："XX著"
    /([\u4e00-\u9fff]{1,6}?)(?:著|编著|主编|编写)/,
    // 作者：XXX
    /作者[:：]\s*([^\s，。;；,，]+)/,
    // "by XXX"
    /by\s+([A-Za-z\s.]+?)(?=\s*(?:\d+|edition|,))/i,
  ];
  for (const p of authorPatterns) {
    const m = outside.match(p);
    if (m && m[1]) {
      const candidate = m[1].trim();
      // 过滤掉常用动词/代词
      if (!/^(我|你|他|她|它|想要|我要|帮我|给我|找|想|麻烦|请|求|求求|有没有)/.test(candidate)) {
        return candidate;
      }
    }
  }
  return undefined;
}

/**
 * 从自然语言查询解析出结构化意图。
 */
export function parseIntent(query: string): SearchIntent {
  const raw = query.trim();

  // 书名号优先提取书名
  const bracketTitle = raw.match(/《([^》]+)》/);
  const title = bracketTitle ? bracketTitle[1].trim() : extractTitle(raw);

  // 提取作者
  const author = extractAuthor(raw);

  // 提取版本
  let edition: string | undefined;
  for (const p of EDITION_PATTERNS) {
    const m = raw.match(p);
    if (m && m[1]) {
      edition = cnNum(m[1]);
      break;
    }
  }

  // 提取特殊版本说明
  let variant: string | undefined;
  const vMatch = raw.match(VARIANT_RE);
  if (vMatch && vMatch[1]) {
    variant = vMatch[1].toLowerCase();
  }

  // 提取语言偏好
  let language: string | undefined;
  const lMatch = raw.match(LANGUAGE_RE);
  if (lMatch && lMatch[1]) {
    const l = lMatch[1].toLowerCase();
    if (l.includes("中文") || l.includes("汉语") || l.includes("中译") || l.includes("简体")) {
      language = "zh";
    } else if (l.includes("english") || l.includes("英文")) {
      language = "en";
    } else if (l.includes("日文") || l.includes("日语")) {
      language = "ja";
    } else if (l.includes("韩文") || l.includes("韩语")) {
      language = "ko";
    }
  }

  // 提取格式
  let format: string | undefined;
  const fMatch = raw.match(FORMAT_RE);
  if (fMatch && fMatch[1]) {
    format = fMatch[1].toLowerCase();
  }

  // 生成搜索关键词组（从简到繁）
  const keywords: string[] = [];
  const core = title || raw;

  // 基础关键词
  keywords.push(core);

  // 加上作者
  if (author) keywords.push(`${core} ${author}`);

  // 加格式
  if (format) keywords.push(`${core} ${format}`);

  // 加版本
  if (edition) {
    keywords.push(`${core} 第${edition}版`);
    keywords.push(`${core} ${edition}th edition`);
  }

  // 特殊版本
  if (variant) {
    keywords.push(`${core} ${variant}`);
  }

  // 加语言
  if (language === "zh") {
    keywords.push(`${core} 中文`);
  }

  // 下载相关的补充
  keywords.push(`${core} download pdf`);
  keywords.push(`${core} 电子书 下载`);

  return {
    title: title || raw,
    author,
    edition,
    translator: undefined,
    variant,
    language,
    format,
    raw,
    keywords: [...new Set(keywords.filter(Boolean))],
  };
}
