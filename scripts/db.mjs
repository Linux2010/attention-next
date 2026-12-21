#!/usr/bin/env node
/**
 * 多数据库统一 Prisma 入口
 *
 *   node scripts/db.mjs generate|push|seed|validate|studio
 *
 * 环境变量：
 *   DB_PROVIDER  sqlite（默认）| mysql | postgres
 *   DATABASE_URL 覆盖连接串（缺省按 provider 用 .env / 内置默认）
 *
 * 内部流程：按 provider 生成 schema 变体 → 调 Prisma CLI（--schema 指向变体）。
 * ⚠️ 切换 provider 后必须重新 generate（Prisma client 的 provider 在生成时固化）。
 */
import { execFileSync } from "child_process";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROVIDERS = ["sqlite", "mysql", "postgres"];
const provider = process.env.DB_PROVIDER || "sqlite";
if (!PROVIDERS.includes(provider)) {
  console.error(`未知 DB_PROVIDER: ${provider}（可选 ${PROVIDERS.join(", ")}）`);
  process.exit(1);
}

const cmd = process.argv[2];
const KNOWN = ["generate", "push", "seed", "validate", "studio", "generate-variant"];
if (!KNOWN.includes(cmd)) {
  console.error(`用法: node scripts/db.mjs <${KNOWN.join("|")}>  （DB_PROVIDER=${provider}）`);
  process.exit(1);
}

// 1. 生成 schema 变体
execFileSync("node", [join(ROOT, "scripts", "prisma-schema.mjs"), provider], { stdio: "inherit" });
const schema = join(ROOT, "prisma", "schema.generated", `${provider}.prisma`);
const env = { ...process.env };

// 2. seed 前置：确保 client 与库结构就绪
const cli = ["npx", "--yes"];
if (cmd === "generate-variant") { console.log("仅生成变体，完成。"); process.exit(0); }
if (cmd === "generate") {
  execFileSync("npx", ["prisma", "generate", `--schema=${schema}`], { cwd: ROOT, stdio: "inherit" });
  console.log(`✓ prisma generate（${provider}）完成`);
  process.exit(0);
}
if (cmd === "validate") {
  // validate 会校验连接串协议，缺 env 时按 provider 给占位串
  if (!env.DATABASE_URL) {
    env.DATABASE_URL =
      provider === "sqlite" ? "file:./prisma/dev.db"
      : provider === "postgres" ? "postgres://u:p@127.0.0.1:5432/attention_next"
      : "mysql://u:p@127.0.0.1:3306/attention_next";
  }
  execFileSync("npx", ["prisma", "validate", `--schema=${schema}`], { cwd: ROOT, stdio: "inherit", env });
  process.exit(0);
}
if (cmd === "studio") {
  execFileSync("npx", ["prisma", "studio", `--schema=${schema}`], { cwd: ROOT, stdio: "inherit" });
  process.exit(0);
}
// push：SQLite 无 DATABASE_URL 时给默认；push 后自动 generate
if (provider === "sqlite" && !env.DATABASE_URL) env.DATABASE_URL = "file:" + join(ROOT, "prisma", "dev.db");
if (cmd === "seed") {
  // seed 前置：结构 + client 就绪
  execFileSync("npx", ["prisma", "db", "push", `--schema=${schema}`, "--skip-generate"], {
    cwd: ROOT, stdio: "inherit", env,
  });
  execFileSync("npx", ["prisma", "generate", `--schema=${schema}`], { cwd: ROOT, stdio: "inherit" });
  execFileSync("node", [join(ROOT, "prisma", "seed.mjs")], { cwd: ROOT, stdio: "inherit", env });
  console.log(`✓ seed（${provider}）完成`);
  process.exit(0);
}
execFileSync("npx", ["prisma", "db", "push", `--schema=${schema}`, "--skip-generate"], {
  cwd: ROOT, stdio: "inherit", env,
});
execFileSync("npx", ["prisma", "generate", `--schema=${schema}`], { cwd: ROOT, stdio: "inherit" });
console.log(`✓ db push（${provider}）+ generate 完成`);
