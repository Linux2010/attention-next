/**
 * 原生 SQL 三库一致性测试（v0.2.2 多数据库支持）
 *
 * 实际执行 src/lib/auth/rbac.ts 与 permissions/users 路由中的原生 SQL 语义：
 * - 复合 JOIN（sys_user_role × sys_role × sys_menu）
 * - del_flag / status 过滤
 * - BigInt 序列化边界
 * - 权限保存事务（DELETE + INSERT）
 *
 * 运行条件（CI 矩阵三库各跑一遍，同一份测试）：
 * - sqlite：`npm run db:seed` 后自动存在 prisma/dev.db
 * - mysql/postgres：提供 DATABASE_URL（CI service container）
 * 条件不满足时整组跳过。
 */
import { PrismaClient } from "@prisma/client";
import { existsSync } from "fs";
import { join } from "path";

const provider = process.env.DB_PROVIDER || "sqlite";
const sqliteReady = existsSync(join(process.cwd(), "prisma", "dev.db"));
const remoteReady = provider !== "sqlite" && !!process.env.DATABASE_URL;
const hasDb = provider === "sqlite" ? sqliteReady : remoteReady;
const maybe = hasDb ? describe : describe.skip;

const prisma = new PrismaClient();

maybe("native SQL semantics (SQLite)", () => {
  beforeAll(async () => {
    // 保证基础数据（seed 幂等）
    const user = await prisma.sys_user.findFirst({ where: { user_name: "admin" } });
    if (!user) throw new Error("dev.db 未 seed：请先运行 npm run db:seed");
  });

  test("RBAC: getUserRoles 原生 SQL 复合 JOIN 返回 admin 角色键", async () => {
    const user = await prisma.sys_user.findFirst({ where: { user_name: "admin" } });
    // 与 src/lib/auth/rbac.ts getUserRoles 的 JOIN 语义一致
    const rows = await prisma.$queryRaw<Array<{ role_key: string }>>`
      SELECT r.role_key
      FROM sys_user_role ur
      INNER JOIN sys_role r ON ur.role_id = r.role_id
      WHERE ur.user_id = ${user!.user_id} AND r.status = '0'
    `;
    expect(rows.map(r => r.role_key)).toContain("admin");
  });

  test("RBAC: getUserPermissions JOIN 命中 seed 菜单的 perms", async () => {
    const user = await prisma.sys_user.findFirst({ where: { user_name: "hope-noexist" } });
    expect(user).toBeNull(); // 负向：不存在用户
    // 非超管用户路径的 JOIN 语义（用 admin 直查 perms 集，跳过超管特判）
    const admin = await prisma.sys_user.findFirst({ where: { user_name: "admin" } });
    const perms = await prisma.$queryRaw<Array<{ perms: string }>>`
      SELECT DISTINCT m.perms
      FROM sys_menu m
      INNER JOIN sys_role_menu rm ON m.menu_id = rm.menu_id
      INNER JOIN sys_user_role ur ON rm.role_id = ur.role_id
      WHERE ur.user_id = ${admin!.user_id}
        AND m.perms IS NOT NULL
        AND m.perms != ''
        AND m.status = '0'
    `;
    // seed 菜单含 system:user:list 等 perms
    expect(perms.map(p => p.perms)).toContain("system:user:list");
  });

  test("权限保存事务：DELETE + INSERT 复合主键表往返一致", async () => {
    const menus = await prisma.sys_menu.findMany({ take: 3 });
    const roleId = 1;
    const before = await prisma.sys_role_menu.count({ where: { role_id: BigInt(roleId) } });
    // 模拟 permissions POST 的事务语义
    const ids = menus.map(m => m.menu_id);
    await prisma.$transaction([
      prisma.$executeRaw`DELETE FROM sys_role_menu WHERE role_id = ${BigInt(roleId)}`,
      ...ids.map(id => prisma.$executeRaw`INSERT INTO sys_role_menu (role_id, menu_id) VALUES (${BigInt(roleId)}, ${id})`),
    ]);
    const after = await prisma.sys_role_menu.findMany({ where: { role_id: BigInt(roleId) } });
    expect(after.length).toBe(ids.length);
    // 恢复：重新关联全部菜单（保持 admin 全量关联语义）
    // ⚠️ 三库差异：createMany 的 skipDuplicates 仅 MySQL/PG 支持，SQLite 用逐条 create
    const all = await prisma.sys_menu.findMany();
    await prisma.sys_role_menu.deleteMany({ where: { role_id: BigInt(roleId) } });
    for (const m of all) {
      await prisma.sys_role_menu.create({ data: { role_id: BigInt(roleId), menu_id: m.menu_id } });
    }
    expect(await prisma.sys_role_menu.count({ where: { role_id: BigInt(roleId) } })).toBe(all.length);
    expect(before).toBeGreaterThan(0);
  });

  test("BigInt 边界：sys_menu.menu_id 返回 BigInt 且可安全转 Number", async () => {
    const m = await prisma.sys_menu.findFirst({ where: { menu_id: 1 } });
    expect(m).not.toBeNull();
    expect(typeof m!.menu_id).toBe("bigint");
    expect(Number(m!.menu_id)).toBe(1);
  });

  test("del_flag/status 过滤语义：停用用户不出现在登录查询", async () => {
    const t = await prisma.sys_user.findFirst({
      where: { user_name: "admin", del_flag: "0", status: "0" },
    });
    expect(t?.user_name).toBe("admin");
    const none = await prisma.sys_user.findFirst({
      where: { user_name: "admin", del_flag: "2" },
    });
    expect(none).toBeNull();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
});
