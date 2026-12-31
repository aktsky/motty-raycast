import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { homedir } from "node:os";
import { join } from "node:path";
import { isIP } from "node:net";
import { existsSync } from "node:fs";

const run = promisify(execFile);
const database = join(homedir(), "Library/Application Support/motty/config.db");
const ports = { ssh: 22, rdp: 3389 };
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
  if (!existsSync(path)) throw new Error("Open Motty and save a host first.");
  try {
    const { stdout } = await run(
      "/usr/bin/sqlite3",
      ["-init", "/dev/null", "-readonly", "-json", path, sql],
      { timeout: 5000, maxBuffer: 8388608 },
    );
    const rows: (Omit<Host, "tags"> & { tags: string })[] = JSON.parse(
      stdout.trim() || "[]",
    );
    return rows.map((row) => {
      if (!row.address || typeof row.address !== "string") throw new Error();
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
    throw new Error(
      "Cannot read Motty’s config.db. Check file access and database format.",
    );
  }
}

export function endpoint(t: Target) {
  const host = t.address.includes(":") ? "[" + t.address + "]" : t.address;
  return (t.user ? t.user + "@" : "") + host + ":" + t.port;
}

export function parseInput(input: string, protocol: Protocol): Target {
  const raw = input.trim();
  const match =
    /^(?:(ssh|rdp):\/\/)?(?:([^@:\s/]+)@)?(\[[^\]]+\]|[^@:\s/]+)(?::([0-9]{1,5}))?\/?$/i.exec(
      raw,
    );
  if (!match)
    throw new Error(
      "Use [user@]host[:port] or user@[IPv6]:port. Do not include passwords.",
    );
  const [, scheme, user = "", host, port] = match;
  if (scheme) protocol = scheme.toLowerCase() as Protocol;
  const target = {
    protocol,
    user,
    address: host.startsWith("[") ? host.slice(1, -1) : host,
    port: port ? Number(port) : ports[protocol],
  };
  launchArgs(target);
  return target;
}
export function launchArgs(t: Target): string[] {
  if (
    !Object.hasOwn(ports, t.protocol) ||
    !Number.isInteger(t.port) ||
    t.port < 1 ||
    t.port > 65535
  )
    throw new Error("Use a port between 1 and 65535.");
  if (
    !isIP(t.address) &&
    (!/^[a-z0-9_][a-z0-9_.-]{0,252}$/i.test(t.address) ||
      /^[\d.]+$/.test(t.address))
  )
    throw new Error("Invalid hostname or IP address.");
  if (t.user && !/^[\p{L}\p{N}_.\\$+@-]+$/u.test(t.user))
    throw new Error("Unsupported username. Do not include a password.");
  if (t.protocol === "rdp") {
    if (!t.user) throw new Error("Enter the RDP username, e.g. user@host.");
    return [
      "rdp://" +
        encodeURIComponent(t.user) +
        "@" +
        endpoint({ ...t, user: "" }),
    ];
  }
  if (t.user.startsWith("-")) throw new Error("Invalid SSH username.");
  return ["ssh", endpoint(t)];
}

export function checkSelection(t: Target, hosts: Host[]) {
  const matches = hosts.filter(
    (h) =>
      h.protocol === t.protocol &&
      h.address.toLowerCase() === t.address.toLowerCase() &&
      h.port === t.port &&
      (!t.user || h.user === t.user),
  );
  if (matches.length > 1)
    throw new Error(
      t.user
        ? "Multiple profiles match. Choose the profile in Motty."
        : "Multiple profiles match. Specify a username.",
    );
  if ("id" in t && matches[0]?.id !== t.id)
    throw new Error("This host changed. Refresh the list.");
}
export async function connect(t: Target) {
  const args = launchArgs(t);
  checkSelection(t, await loadHosts());
  const app = [
    "/Applications/Motty.app",
    join(homedir(), "Applications/Motty.app"),
  ].find((p) => existsSync(p));
  if (!app) throw new Error("Install Motty in Applications.");
  // A second launch forwards arguments to the running Motty instance.
  try {
    await run("/usr/bin/open", ["-n", "-a", app, "--args", ...args], {
      timeout: 10000,
    });
  } catch {
    throw new Error("Could not launch Motty. Open it manually and try again.");
  }
}
