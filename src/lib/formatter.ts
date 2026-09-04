/**
 * 结果格式化 — 把 SearchResponse 渲染为人类可读的文字报告
 */

import { LEGALITY_LABELS, FORMAT_LABELS } from "./domain.js";
import { Legality, type SearchResponse } from "../types.js";

/** 把响应渲染为 markdown 文本 */
export function formatResponse(resp: SearchResponse): string {
  const i = resp.intent;
  const lines: string[] = [];

  // 头部
  lines.push(`# 🔍 搜索增强结果`);
  lines.push(``);
  lines.push(`**查询**: ${i.raw}`);
  lines.push(``);

  // 意图解析
  lines.push(`**解析**:`);
  const intentParts: string[] = [];
  if (i.title) intentParts.push(`📕 书名: **${i.title}**`);
  if (i.author) intentParts.push(`✍️ 作者: ${i.author}`);
  if (i.edition) intentParts.push(`📌 版次: **第${i.edition}版**`);
  if (i.variant) intentParts.push(`🔖 特殊版: ${i.variant}`);
  if (i.language) intentParts.push(`🌐 语言: ${i.language === "zh" ? "中文" : "英文"}`);
  lines.push(intentParts.join(" · "));
  lines.push(``);

  // 搜索信息
  lines.push(`**搜索轮次**: ${resp.meta.round === 1 ? "一轮命中 ✅" : "两轮搜索 🔄"}`);
  lines.push(`**耗时**: ${resp.meta.elapsedMs}ms`);
  lines.push(`**引擎状态**: ${resp.engines.map((e) => `${e.name}${e.ok ? ` ✓(${e.count})` : ` ✗(${e.error ?? ""})`}`).join(" · ")}`);
  lines.push(``);

  // 结果分类展示
  const results = resp.results;
  if (results.length === 0) {
    lines.push(`⚠️ 没有找到结果。`);
    lines.push(``);
    lines.push(`**建议**: 请更换更简单/不同的关键词，或检查网络连接。`);
    return lines.join("\n");
  }

  // 先展示文件直链结果
  const files = results.filter((r) => r.isFile);
  const links = results.filter((r) => !r.isFile);

  if (files.length > 0) {
    lines.push(`---`);
    lines.push(`## 📄 文件资源 (${files.length})`);
    lines.push(``);
    files.slice(0, 10).forEach((r, idx) => {
      const label = LEGALITY_LABELS[r.legality] ?? "";
      const fmt = r.format ? FORMAT_LABELS[r.format] ?? r.format : "";
      lines.push(`${idx + 1}. **[${r.title}](${r.url})**`);
      lines.push(`   ${label}${fmt ? ` · ${fmt}` : ""} · ${r.domain} · 评分 ${r.score}`);
      if (r.snippet) lines.push(`   > ${r.snippet.slice(0, 120)}`);
      lines.push(``);
    });
  }

  if (links.length > 0) {
    lines.push(`---`);
    lines.push(`## 🔗 相关链接 (${links.length})`);
    lines.push(``);
    links.slice(0, 10).forEach((r, idx) => {
      const label = LEGALITY_LABELS[r.legality] ?? "";
      lines.push(`${idx + 1}. [${r.title}](${r.url})`);
      lines.push(`   ${label} · ${r.domain} · 评分 ${r.score}`);
      if (r.snippet) lines.push(`   > ${r.snippet.slice(0, 120)}`);
      lines.push(``);
    });
  }

  // 合规提示
  const pirated = results.filter((r) => r.legality === Legality.PIRATED);
  if (pirated.length > 0) {
    lines.push(`---`);
    lines.push(`## ⚖️ 合规提示`);
    lines.push(``);
    lines.push(`以上标有 "⚠️ 版权存疑" 的资源可能侵犯版权。建议优先使用正版渠道获取资源。`);
    lines.push(`本工具仅做信息检索与标注，不提供内容下载服务。`);
  }

  lines.push(`---`);
  lines.push(`*工具: sousuozengqiang v0.1.0 · 搜索增强 MVP*`);
  return lines.join("\n");
}

/** 简版输出（用于 dsh 工具返回值等场景） */
export function formatBrief(resp: SearchResponse): string {
  const results = resp.results;
  const files = results.filter((r) => r.isFile);
  const top = files.length > 0 ? files.slice(0, 3) : results.slice(0, 3);

  const lines: string[] = [];
  lines.push(`搜索「${resp.intent.title}」第${resp.meta.round}轮`);
  lines.push(`共 ${results.length} 条结果，其中文件资源 ${files.length} 条`);
  lines.push(``);
  for (const r of top) {
    const label = LEGALITY_LABELS[r.legality] ?? "";
    lines.push(`- ${label} [${r.title}](${r.url})`);
  }
  return lines.join("\n");
}
