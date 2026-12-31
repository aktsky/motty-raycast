import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { homedir } from "node:os";
import { join } from "node:path";

import { existsSync } from "node:fs";

const run = promisify(execFile);
const database = join(homedir(), "Library/Application Support/motty/config.db");
export const ports = { ssh: 22, rdp: 3389 };
export type Protocol = keyof typeof ports;
export type Target = {
  protocol: Protocol;
  user: string;
  address: string;
  port: number;
};
export type Host = Target & {
  id: string;
  label: string;
  folder: string;
  tags: string[];
};

const sql = `
-- Validate required columns at statement preparation, even for an empty store.
WITH hosts AS (
 SELECT id, json_extract(CAST(payload AS TEXT),'$.d') AS d
 FROM records WHERE kind='host' AND deleted=0
)
SELECT id, coalesce(nullif(d->>'protocol',''),'ssh') AS protocol,
 d->>'address' AS address, coalesce(d->>'user','') AS user,
 d->>'port' AS port, coalesce(d->>'label','') AS label,
 coalesce(d->>'group','') AS folder, coalesce(d->'tags','[]') AS tags
FROM hosts WHERE protocol IN ('ssh','rdp') ORDER BY label COLLATE NOCASE`;

export async function loadHosts(path = database): Promise<Host[]> {
  if (!existsSync(path)) throw new DatabaseError("missing");
  let stdout: string;
  try {
    ({ stdout } = await run(
      "/usr/bin/sqlite3",
      ["-init", "/dev/null", "-readonly", "-json", path, sql],
      { timeout: 5000, maxBuffer: 8388608 },
    ));
  } catch (e) {
    const detail = (e as { stderr?: string }).stderr ?? "";
    throw new DatabaseError(
      /no such (table|column)|malformed JSON|not a database/i.test(detail)
        ? "schema"
        : "access",
    );
  }
  try {
    const rows: (Omit<Host, "tags"> & { tags: string })[] = JSON.parse(
      stdout.trim() || "[]",
    );
    return rows.map((row) => {
      if (
        !row.id ||
        !row.address ||
        ![row.id, row.address, row.label, row.folder, row.user].every(
          (x) => typeof x === "string",
        ) ||
        (row.port != null &&
          (!Number.isInteger(row.port) || row.port < 1 || row.port > 65535))
      )
        throw new Error();
      const tags = JSON.parse(row.tags);
      return {
        ...row,
        port: row.port ?? ports[row.protocol],
        tags: Array.isArray(tags)
          ? tags.filter((t) => typeof t === "string")
          : [],
      };
    });
  } catch {
    throw new DatabaseError("schema");
  }
}

export const databaseMessages = {
  missing: "No config.db found. Open Motty and save a host first.",
  access: "Cannot read config.db. Check file access and retry.",
  schema: "Unsupported host database format. Check for an extension update.",
};
export class DatabaseError extends Error {
  code: keyof typeof databaseMessages;
  constructor(code: keyof typeof databaseMessages) {
    super(databaseMessages[code]);
    this.code = code;
  }
}
