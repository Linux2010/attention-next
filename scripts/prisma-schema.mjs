#!/usr/bin/env node
/**
 * Prisma 多数据库 schema 变体生成器
 *
 * prisma/schema.prisma 是 MySQL 母版（@db.* 注解最全形态）。
 * 按 provider 生成变体到 prisma/schema.generated/<provider>.prisma：
 *   node scripts/prisma-schema.mjs <sqlite|mysql|postgres>
 *
 * 映射规则（母版 → 目标库）：
 *   postgres: @db.DateTime(n) → @db.Timestamp(n)；@db.Blob 移除（Bytes→bytea）；其余保留
 *   sqlite:   全部 @db.* 移除（SQLite 动态类型，Bytes/DateTime 原生支持）
 *   mysql:    原样（母版）
 */
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MASTER = join(ROOT, "prisma", "schema.prisma");
const OUT_DIR = join(ROOT, "prisma", "schema.generated");

const PROVIDERS = ["sqlite", "mysql", "postgres"];

const RULES = {
  mysql: [],
  postgres: [
    [/@db\.DateTime\((\d+)\)/g, "@db.Timestamp($1)"],
    [/@db\.Blob/g, ""],
  ],
  sqlite: [
    [/@db\.\w+(\(\d+(,\s*\d+)?\))?/g, ""],
  ],
};

/** SQLite 不支持非主键自增（如 sys_job.job_id 属复合主键成员）：移除非 @id 行的 autoincrement 默认值 */
function stripNonIdAutoincrement(src) {
  return src
    .split("\n")
    .map(line => (/@id\b/.test(line) ? line : line.replace(/\s+@default\(autoincrement\(\)\)/, "")))
    .join("\n");
}

function generate(provider) {
  const rules = RULES[provider];
  if (!rules) throw new Error(`未知 provider: ${provider}（可选 ${PROVIDERS.join(", ")}）`);
  let src = readFileSync(MASTER, "utf8");
  src = src.replace(/provider\s*=\s*"mysql"/, `provider = "${provider}"`);
  // SQLite 注入本机绝对路径（file: 相对路径以 schema 目录解析，易踩坑；绝对路径实现零配置）
  if (provider === "sqlite") {
    src = src.replace(/url\s*=\s*env\("DATABASE_URL"\)/, `url = "file:${join(ROOT, "prisma", "dev.db")}"`);
  }
  for (const [re, to] of rules) src = src.replace(re, to);
  // 清理移除注解后可能出现的行尾空白
  src = src.split("\n").map(l => l.replace(/\s+$/, "")).join("\n");
  if (provider === "sqlite") src = stripNonIdAutoincrement(src);
  const out = join(OUT_DIR, `${provider}.prisma`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, src);
  // 变体里不允许残留母版专属注解
  const illegal = src.match(/@db\.(Blob|DateTime)/g);
  if (provider === "sqlite" && illegal) throw new Error(`sqlite 变体残留 MySQL 注解: ${illegal}`);
  if (provider === "postgres" && src.includes("@db.Blob")) throw new Error("postgres 变体残留 @db.Blob");
  console.log(`✓ ${provider} → ${out} (${src.split("\n").length} 行)`);
  return out;
}

const provider = process.argv[2];
if (!provider || !PROVIDERS.includes(provider)) {
  console.error(`用法: node scripts/prisma-schema.mjs <${PROVIDERS.join("|")}>`);
  process.exit(1);
}
generate(provider);
