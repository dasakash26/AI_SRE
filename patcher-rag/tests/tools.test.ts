import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { cloneRepo, replaceInFile } from "../src/lib/tools";

describe("patcher tools", () => {
  test("rejects shell injection and non-GitHub clone URLs", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "patcher-test-"));
    try {
      await expect(cloneRepo('https://github.com/a/b"; touch /tmp/unsafe', path.join(dir, "clone"))).rejects.toThrow();
      await expect(cloneRepo("https://example.com/a/b", path.join(dir, "clone"))).rejects.toThrow();
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  test("replaces an exact string and reports missing strings", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "patcher-test-"));
    try {
      const file = path.join(dir, "source.ts");
      await writeFile(file, "const value = 1;\n");
      expect((await replaceInFile(file, "value = 1", "value = 2")).success).toBe(true);
      expect(await readFile(file, "utf8")).toBe("const value = 2;\n");
      expect((await replaceInFile(file, "missing", "x")).success).toBe(false);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
