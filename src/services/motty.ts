import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import semver from "semver";
import { bundleId } from "../config/compatibility.ts";

const run = promisify(execFile);
export type Installation = { path: string; version: string | null };
export async function inspectBundle(
  path: string,
): Promise<Installation | undefined> {
  const plist = join(path, "Contents/Info.plist");
  if (!existsSync(path)) return;
  const read = async (key: string) =>
    (
      await run("/usr/bin/plutil", ["-extract", key, "raw", "-o", "-", plist], {
        timeout: 3000,
      })
    ).stdout.trim();
  if ((await read("CFBundleIdentifier").catch(() => null)) !== bundleId) return;
  const version = semver.valid(
    await read("CFBundleShortVersionString").catch(() => null),
  );
  return { path, version };
}
export async function discover(
  additional: () => Promise<string[]> = async () => [],
) {
  const paths = [
    "/Applications/Motty.app",
    join(homedir(), "Applications/Motty.app"),
  ];
  for (const path of paths) {
    const app = await inspectBundle(path);
    if (app) return app;
  }
  for (const path of new Set(await additional())) {
    if (paths.includes(path)) continue;
    const app = await inspectBundle(path);
    if (app) return app;
  }
}
export async function launch(app: Installation, args: string[]) {
  try {
    await run("/usr/bin/open", ["-n", "-a", app.path, "--args", ...args], {
      timeout: 10000,
    });
  } catch {
    throw new Error("Could not start Motty. Open it manually and retry.");
  }
}
