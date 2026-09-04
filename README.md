# 🔍 sousuozengqiang · 搜索增强模块

> 让 AI 能搜到普通搜索搜不到的东西。

**MVP 目标**：用一句自然语言描述"要找的特定资料"（如书名 + 版次 + 特殊版本 + 语言），
从多个来源聚合搜索，找到**真实可获取的文件资源**，如实标注来源（正版/开放/版权存疑）。

## 为什么需要这个模块？

普通搜索引擎对这类查询无能为力：
> "我想要《物理学基础》哈里德著这本书的电子版，第12版，需要 extended 版，最好中文"

问题本质：**多约束 + 领域知识 + 跨语言 + 跨信源** 的多跳检索问题。
普通搜索引擎只能做关键词匹配，做不了版本消歧、格式推断、来源标注。

## 安装与使用

```bash
npm install
npm run build

# CLI 直接使用
node dist/cli.js "我想要《物理学基础》哈里德著 第12版 extended 中文"
```

## 核心设计

### 搜索流程（多轮增强）

```
自然语言 → 意图解析器 → Round1: 多引擎高精度搜索
                         ↓ (命中不足)
                         Round2: 低精度/换语言扩展搜索
                         ↓
                   结果合并 + 排序 + 来源标注
```

### 关键能力

| 能力 | 说明 |
|---|---|
| 🔍 意图解析 | 从自然语言提取书名/作者/版次/变体/语言 |
| 🌐 多引擎聚合 | DuckDuckGo / Bing / Baidu（无需 API key） |
| 📄 文件识别 | 识别 PDF/EPUB/MOBI/AZW3 等直链资源 |
| 🏷️ 来源标注 | 正版🟢 / 开放🔓 / 未知⚪ / 版权存疑⚠️ |
| 🔄 多轮搜索 | 第一轮高精度，不够则第二轮扩词 |

### 架构模块

```
src/
  index.ts          # 公共 API 导出
  types.ts          # 类型定义
  cli.ts            # CLI 入口
  engines/          # 各搜索引擎实现
    base.ts         #   基类（fetch + HTML 解析 + 去重）
    duckduckgo.ts   #   DuckDuckGo
    bing.ts         #   Bing
    baidu.ts        #   Baidu
    index.ts        #   引擎注册与统一调度
  lib/
    parser.ts       # 自然语言 → 结构化意图
    enhancer.ts     # 搜索增强核心编排
    formatter.ts    # 结果渲染
    domain.ts       # 域名分类表（正版/盗版识别）
```

## 版权立场

- **能搜到的都搜到**：包括正版、开放获取、以及版权存疑的第三方资源
- **如实标注**：对每种资源标注来源合法性，不隐瞒也不推送
- **引导不强制**：版权存疑资源明确标出"版权存疑"字样，建议优先正版
- **不提供内容**：工具只负责搜索与标注，不承载下载/托管

## 将来扩展

- **Open Library 版本校验**：接入 Open Library 权威元数据做版本消歧
- **dsh 插件打包**：通过 cordis.patch.yml 打包为 dsh 插件，注册 search_* 工具
- **dsh-openliulan 整合**：用浏览器引擎打开搜索结果页做深度提取
- **更多引擎/信源**：图书馆 OPAC、Z-library（标注）、archive.org 等

## 开发者

```bash
npm run typecheck   # 类型检查
npm test            # 单元测试
npm run dev -- "搜索语句"  # 开发模式调试
```
