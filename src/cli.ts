#!/usr/bin/env node
/**
 * sousuozengqiang CLI
 *
 * 用法:
 *   npx tsx src/cli.ts "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要extended版，最好中文"
 */

import { enhanceSearch } from "./lib/enhancer.js";
import { formatResponse } from "./lib/formatter.js";
import { parseIntent } from "./lib/parser.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error(`用法: sqz "自然语言查询，如：找《XX》作者 第X版 pdf"`);
    process.exit(1);
  }

  const query = args.join(" ");
  console.error(`🔍 查询: ${query}\n`);

  try {
    const resp = await enhanceSearch(query, {
      onLog: (msg) => console.error(msg),
    });
    console.log("\n" + formatResponse(resp));
  } catch (err) {
    console.error(`❌ 搜索失败: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
