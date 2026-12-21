/**
 * 初始数据 seed（跨库：SQLite / MySQL / PostgreSQL 通用）
 *
 *   DB_PROVIDER=sqlite node scripts/db.mjs seed
 *
 * 内容：admin 账号 + 超管角色 + 系统管理菜单树 + 示例字典 + demo 数据。
 * 幂等：重复执行不重复插入。密码 bcrypt( PlainText: admin / admin123 —— 首登请改密 )
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const provider = process.env.DB_PROVIDER || "sqlite";

// 读 .env（存在才读；不覆盖已注入的环境变量）
const envFile = join(ROOT, ".env");
if (existsSync(envFile) && !process.env.DATABASE_URL) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
}
// SQLite 默认连接串（与 scripts/db.mjs 约定一致）
if (provider === "sqlite" && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:" + join(ROOT, "prisma", "dev.db");
}

const prisma = new PrismaClient();
const now = () => new Date();

async function main() {
  console.log(`seed 开始（provider=${provider}, url=${process.env.DATABASE_URL?.replace(/:[^:@]*@/, ":***@")}）`);

  // 1. admin 账号
  const passwordHash = bcrypt.hashSync("admin123", 10);
  const admin = await prisma.sys_user.upsert({
    where: { user_id: 1 },
    update: {},
    create: {
      user_id: 1,
      user_name: "admin",
      nick_name: "超级管理员",
      user_type: "00",
      password: passwordHash,
      status: "0",
      del_flag: "0",
      create_by: "seed",
      create_time: now(),
      remark: "seed 初始账号（admin123，首登请改密）",
    },
  });
  console.log("✓ admin 账号:", admin.user_name);

  // 2. 超管角色 + 关联
  await prisma.sys_role.upsert({
    where: { role_id: 1 },
    update: {},
    create: { role_id: 1, role_name: "超级管理员", role_key: "admin", role_sort: 1, status: "0", create_by: "seed", create_time: now() },
  });
  const existsUR = await prisma.sys_user_role.findFirst({ where: { user_id: admin.user_id, role_id: 1 } });
  if (!existsUR) await prisma.sys_user_role.create({ data: { user_id: admin.user_id, role_id: 1 } });
  console.log("✓ 角色 admin + 关联");

  // 3. 菜单树（固定 ID，RuoYi 惯例编号）
  const menus = [
    { menu_id: 1, menu_name: "系统管理", parent_id: 0, order_num: 1, path: "system", menu_type: "M", icon: "system" },
    { menu_id: 100, menu_name: "用户管理", parent_id: 1, order_num: 1, path: "users", menu_type: "C", perms: "system:user:list", icon: "user" },
    { menu_id: 101, menu_name: "角色管理", parent_id: 1, order_num: 2, path: "roles", menu_type: "C", perms: "system:role:list", icon: "peoples" },
    { menu_id: 102, menu_name: "菜单管理", parent_id: 1, order_num: 3, path: "menus", menu_type: "C", perms: "system:menu:list", icon: "tree-table" },
    { menu_id: 103, menu_name: "部门管理", parent_id: 1, order_num: 4, path: "depts", menu_type: "C", perms: "system:dept:list", icon: "tree" },
    { menu_id: 104, menu_name: "岗位管理", parent_id: 1, order_num: 5, path: "posts", menu_type: "C", perms: "system:post:list", icon: "post" },
    { menu_id: 105, menu_name: "字典管理", parent_id: 1, order_num: 6, path: "dicts", menu_type: "C", perms: "system:dict:list", icon: "dict" },
    { menu_id: 2, menu_name: "系统监控", parent_id: 0, order_num: 2, path: "monitor", menu_type: "M", icon: "monitor" },
    { menu_id: 200, menu_name: "登录日志", parent_id: 2, order_num: 1, path: "login-logs", menu_type: "C", perms: "monitor:logininfor:list", icon: "logininfor" },
    { menu_id: 201, menu_name: "操作日志", parent_id: 2, order_num: 2, path: "oper-logs", menu_type: "C", perms: "monitor:operlog:list", icon: "form" },
    { menu_id: 3, menu_name: "示例模块", parent_id: 0, order_num: 3, path: "sample", menu_type: "M", icon: "star" },
    { menu_id: 300, menu_name: "示例数据", parent_id: 3, order_num: 1, path: "items", menu_type: "C", perms: "sample:item:list", icon: "list" },
  ];
  for (const m of menus) {
    await prisma.sys_menu.upsert({
      where: { menu_id: m.menu_id },
      update: { menu_name: m.menu_name, path: m.path, perms: m.perms ?? null, icon: m.icon },
      create: { ...m, status: "0", visible: "0", is_frame: 1, is_cache: 0, create_by: "seed", create_time: now() },
    });
  }
  console.log(`✓ 菜单 ${menus.length} 条`);

  // 3b. 超管角色的菜单关联（权限页 assigned 数据源；admin 特判之外仍需基础关联）
  let rmInserted = 0;
  for (const m of menus) {
    const exists = await prisma.sys_role_menu.findFirst({ where: { role_id: 1, menu_id: m.menu_id } });
    if (!exists) {
      await prisma.sys_role_menu.create({ data: { role_id: 1, menu_id: m.menu_id } });
      rmInserted++;
    }
  }
  console.log(`✓ 角色-菜单关联 ${rmInserted} 条`);

  // 4. 示例字典
  await prisma.sys_dict_type.upsert({
    where: { dict_type: "sys_normal_disable" },
    update: {},
    create: { dict_id: 1, dict_name: "系统开关", dict_type: "sys_normal_disable", status: "0", create_by: "seed", create_time: now(), remark: "正常/停用" },
  });
  const dictData = [
    { dict_code: 1, dict_sort: 1, dict_label: "正常", dict_value: "0", dict_type: "sys_normal_disable", list_class: "default" },
    { dict_code: 2, dict_sort: 2, dict_label: "停用", dict_value: "1", dict_type: "sys_normal_disable", list_class: "danger" },
    { dict_code: 3, dict_sort: 1, dict_label: "启用", dict_value: "active", dict_type: "demo_status", list_class: "success" },
    { dict_code: 4, dict_sort: 2, dict_label: "停用", dict_value: "inactive", dict_type: "demo_status", list_class: "danger" },
  ];
  await prisma.sys_dict_type.upsert({
    where: { dict_type: "demo_status" },
    update: {},
    create: { dict_id: 2, dict_name: "示例状态", dict_type: "demo_status", status: "0", create_by: "seed", create_time: now() },
  });
  for (const d of dictData) {
    await prisma.sys_dict_data.upsert({ where: { dict_code: d.dict_code }, update: {}, create: { ...d, status: "0", create_by: "seed", create_time: now() } });
  }
  console.log("✓ 字典 2 类 / 4 项");

  // 5. demo 示例数据
  const demoCount = await prisma.demo_item.count();
  if (demoCount === 0) {
    await prisma.demo_item.createMany({
      data: [
        { name: "示例记录 A", status: "active", create_time: now() },
        { name: "示例记录 B", status: "inactive", create_time: now() },
        { name: "示例记录 C", status: "active", create_time: now() },
      ],
    });
    console.log("✓ 示例数据 3 条");
  } else {
    console.log(`✓ 示例数据已存在 ${demoCount} 条，跳过`);
  }

  // 6. 一致性断言
  const [users, roles, menusN] = [await prisma.sys_user.count(), await prisma.sys_role.count(), await prisma.sys_menu.count()];
  console.log(`断言: users=${users} roles=${roles} menus=${menusN}`);
  if (users < 1 || roles < 1 || menusN < menus.length) throw new Error("seed 结果不足，检查失败项");
  console.log("seed 完成。登录: admin / admin123（首登请改密）");
}

main()
  .catch(e => { console.error("seed 失败:", e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
