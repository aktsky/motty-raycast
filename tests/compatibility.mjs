import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { assess, diagnostics, issue } from "../src/services/compatibility.ts";
import { loadHosts, DatabaseError } from "../src/services/database.ts";
import { directoryFor, terminalArgs } from "../src/services/terminal.ts";
import { inspectBundle } from "../src/services/motty.ts";

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), "motty compatibility "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const app = {
  path: "/Users/private-name/Applications/Motty.app",
  version: "0.5.22",
};
const unavailable = async () => {
  throw new DatabaseError("schema");
};
test("bundle identity, malformed version and plist parsing", async (t) => {
  const dir = temporary(t);
  mkdirSync(join(dir, "Contents"));
  const write = (id, version) =>
    writeFileSync(
      join(dir, "Contents/Info.plist"),
      JSON.stringify({
        CFBundleIdentifier: id,
        CFBundleShortVersionString: version,
      }),
    );
  write("wrong.app", "9.0.0");
  assert.equal(await inspectBundle(dir), undefined);
  write("dev.motty.app", "invalid");
  assert.equal((await inspectBundle(dir)).version, null);
  write("dev.motty.app", "0.5.22");
  assert.equal((await inspectBundle(dir)).version, "0.5.22");
});
test("missing, unreadable and old versions block before accessing SQLite", async () => {
  let reads = 0;
  for (const version of [undefined, null, "0.5.9", "0.5.18", "0.5.19-beta.1"]) {
    const r = await assess(
      version === undefined ? undefined : { ...app, version },
      "all",
      async () => {
        reads++;
        return [];
      },
    );
    for (const feature of ["search", "quick", "tab", "window", "finder"])
      assert.ok(issue(r, feature)?.action);
  }
  assert.equal(reads, 0);
});
test("minimum, current, and newer versions without a hard ceiling", async () => {
  for (const version of ["0.5.19", "0.5.22", "0.5.100", "1.0.0"]) {
    const r = await assess({ ...app, version }, "all", async () => []);
    assert.equal(issue(r, "search"), undefined);
    assert.equal(issue(r, "quick"), undefined);
  }
});
test("terminals never read the host database", async () => {
  let reads = 0;
  for (const mode of ["tab", "window", "finder"]) {
    const r = await assess(app, mode, async () => {
      reads++;
      return [];
    });
    assert.equal(issue(r, mode), undefined);
  }
  assert.equal(reads, 0);
});
test("database incompatibility affects only remote commands", async () => {
  const r = await assess(app, "all", unavailable);
  assert.match(issue(r, "quick").message, /format/);
  assert.ok(issue(r, "search"));
  assert.equal(issue(r, "tab"), undefined);
});
test("copied report omits user paths, hosts and raw errors", async () => {
  for (const read of [
    async () => [{ user: "private-name", address: "private-server" }],
    async () => {
      throw Error("private-error");
    },
  ]) {
    const r = await assess(app, "all", read);
    const result = JSON.stringify(diagnostics(r, "0.2.0"));
    assert.doesNotMatch(result, /private-|Users/);
    assert.match(result, /0\.5\.22/);
  }
});
test("missing database, wrong columns, missing payload fields and empty database", async (t) => {
  const path = join(temporary(t), "config.db");
  const sql = (s) => execFileSync("/usr/bin/sqlite3", [path, s]);
  await assert.rejects(loadHosts(path), { code: "missing" });
  sql("create table records(id,kind,deleted);");
  await assert.rejects(loadHosts(path), { code: "schema" });
  sql("alter table records add column payload;");
  assert.deepEqual(await loadHosts(path), []);
  sql(`insert into records values('1','host',0,'{"unknown":true}');`);
  await assert.rejects(loadHosts(path), { code: "schema" });
});
test("new tab vs window, directory is one literal argument", () => {
  assert.deepEqual(terminalArgs("tab"), ["--local-shell", "--reuse-window"]);
  assert.deepEqual(terminalArgs("window"), ["--local-shell"]);
  const path = "/tmp/测试 space; $(echo test)";
  assert.deepEqual(terminalArgs("finder", path), [
    "--local-shell",
    "--reuse-window",
    "--dir=" + path,
  ]);
  assert.throws(() => terminalArgs("finder", "--command=bad"));
  assert.deepEqual(terminalArgs("finder"), terminalArgs("tab"));
});
test("Finder folders, files, empty selection and stale selection", async (t) => {
  const dir = temporary(t);
  const file = join(dir, "字.txt");
  writeFileSync(file, "");
  assert.equal(await directoryFor(file), dir);
  assert.equal(await directoryFor(dir), dir);
  assert.equal(await directoryFor(""), undefined);
  await assert.rejects(directoryFor(file + "missing"));
});
