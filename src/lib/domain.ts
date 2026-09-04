/**
 * 域名分类表 — 判断一个来源域名的合法性倾向
 *
 * 规则来源：
 * - 出版社官网 / 书店 / 图书馆 为合法来源
 * - 知名的第三方库多为版权存疑来源
 * - 搜索增强的目标不是做道德审判，而是如实告知来源性质
 */

import { Legality, type FileFormat } from "../types.js";

/** 已知的正版/官方来源关键词 */
const LEGAL_KEYWORDS = [
  "wiley.com", "springer.com", "pearson.com", "elsevier.com", "cambridge.org",
  "oup.com", "routledge.com", "oreilly.com", "amazon.com", "amazon.cn",
  "jd.com", "dangdang.com", "douban.com", "taobao.com",
  "pubmed", "ncbi.nlm.nih.gov", "arxiv.org", "openstax.org",
  "gutenberg.org", "openlibrary.org", "archive.org", "worldcat.org",
  "press", "university", "edu.cn", ".edu", "zhihu.com",
];

/** 已知的第三方库/盗版来源关键词 */
const PIRATE_KEYWORDS = [
  "z-lib", "zlib", "z-library", "libgen", "librarygenesis", "booksc.org",
  "annas-archive", "1lib", "bookfi", "b-ok", "epdf", "vdoc",
  "docer", "book118", "doc88", "renrendoc", "wenku", "docin",
  "verypdf", "ebookdz", "libreria",
];

/** 开放/公共领域来源 */
const OPEN_KEYWORDS = [
  "gutenberg.org", "archive.org", "openlibrary.org", "openstax.org",
  "libretexts", "cnx.org", "merlot", "oercommons",
];

/**
 * 根据域名判断来源合法性
 */
export function classifyDomain(host: string): Legality {
  if (!host) return Legality.UNKNOWN;
  const h = host.toLowerCase();

  // 先判断是否开放获取
  for (const kw of OPEN_KEYWORDS) {
    if (h.includes(kw)) return Legality.OPEN;
  }

  // 判断盗版关键词
  for (const kw of PIRATE_KEYWORDS) {
    if (h.includes(kw)) return Legality.PIRATED;
  }

  // 判断正版
  for (const kw of LEGAL_KEYWORDS) {
    if (h.includes(kw)) return Legality.LEGAL;
  }

  return Legality.UNKNOWN;
}

/** 返回格式的中文标签 */
export const FORMAT_LABELS: Record<string, string> = {
  pdf: "PDF",
  epub: "EPUB",
  mobi: "MOBI",
  azw3: "AZW3",
  djvu: "DJVU",
  txt: "TXT",
  doc: "DOC",
  docx: "DOCX",
  html: "HTML",
  other: "其他",
};

/** 返回合法性的中文标签 */
export const LEGALITY_LABELS: Record<string, string> = {
  [Legality.LEGAL]: "🟢 正版/官方",
  [Legality.OPEN]: "🔓 开放获取",
  [Legality.UNKNOWN]: "⚪ 来源未知",
  [Legality.PIRATED]: "⚠️ 版权存疑",
};

/** 根据 URL 猜测文件格式 */
export function guessFormat(url: string): FileFormat | null {
  const u = url.toLowerCase().split("?")[0];
  const extMatch = u.match(/\.([a-z0-9]{2,5})$/i);
  if (!extMatch) return null;
  const ext = extMatch[1].toLowerCase();
  const map: Record<string, string> = {
    pdf: "pdf", epub: "epub", mobi: "mobi", azw3: "azw3",
    djvu: "djvu", txt: "txt", doc: "doc", docx: "docx",
    html: "html", htm: "html",
  };
  return (map[ext] as FileFormat) || null;
}

/** 提取域名 */
export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}
