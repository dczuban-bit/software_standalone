import { describe, it, expect } from "vitest";
import { prisma } from "./prisma.js";

describe("Prisma database connection", () => {
  it("connects to SQLite", async () => {
    await expect(prisma.$connect()).resolves.toBeUndefined();
    await expect(prisma.$queryRaw`SELECT 1`).resolves.toBeDefined();
  });
});
