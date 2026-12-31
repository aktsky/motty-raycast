import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  parseInput,
  launchArgs,
  loadHosts,
  checkSelection,
} from "../src/hosts.ts";
const ssh = (s) => launchArgs(parseInput(s, "ssh"));
test("SSH destination and ports", () => {
  assert.deepEqual(ssh("example.org"), ["ssh", "example.org:22"]);
  assert.deepEqual(ssh("ssh://ops@[::1]:2222"), ["ssh", "ops@[::1]:2222"]);
});
test("RDP user encoding", () =>
  assert.deepEqual(ssh("rdp://DOMAIN\\ops@pc"), [
    "rdp://DOMAIN%5Cops@pc:3389",
  ]));
test("invalid destinations", () => {
  for (const s of [
    "",
    "-p",
    "host:0",
    "host:65536",
    "foo;ls",
    "a b",
    "user:pass@host",
    "a?b",
    "rdp://pc",
    "ssh://-l@pc",
    "localhost/abc",
  ])
    assert.throws(() => ssh(s));
});
test("ambiguous or changed profiles", () => {
  const a = { ...parseInput("user@pc", "ssh"), id: "1" };
  assert.throws(() => checkSelection(a, [a, { ...a, id: "2" }]));
  assert.throws(() => checkSelection(a, []));
  assert.doesNotThrow(() =>
    checkSelection(a, [a, { ...a, id: "2", user: "admin" }]),
  );
});
test("SQLite excludes tombstones, secrets and other protocols", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "motty-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = join(dir, "config.db");
  execFileSync("/usr/bin/sqlite3", [
    db,
    `CREATE TABLE records(id,kind,deleted,payload);
 INSERT INTO records VALUES ('1','host',0,cast('{"d":{"address":"host","tags":["lab"],"authentication":"secret"}}' as blob)),('2','host',1,NULL),('3','host',0,'{"d":{"protocol":"vnc"}}'),('4','other',0,'{}');`,
  ]);
  assert.deepEqual(await loadHosts(db), [
    {
      id: "1",
      protocol: "ssh",
      address: "host",
      user: "",
      port: 22,
      label: "",
      folder: "",
      tags: ["lab"],
    },
  ]);
});
