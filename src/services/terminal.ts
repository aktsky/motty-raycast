import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { stat } from "node:fs/promises";
import { dirname, isAbsolute } from "node:path";

const finderScript = `tell application "Finder"
  set picked to selection
  if (count of picked) > 0 then return POSIX path of ((item 1 of picked) as alias)
  if (count of Finder windows) > 0 then return POSIX path of ((target of front Finder window) as alias)
  return ""
end tell`;
export async function directoryFor(path: string) {
  if (!path) return undefined;
  if (!isAbsolute(path)) throw new Error("Invalid Finder path.");
  try {
    return (await stat(path)).isDirectory() ? path : dirname(path);
  } catch {
    throw new Error(
      "Finder item unavailable. Select a local folder and try again.",
    );
  }
}
export async function finderDirectory() {
  let path: string;
  try {
    const result = await promisify(execFile)(
      "/usr/bin/osascript",
      ["-e", finderScript],
      { timeout: 15000 },
    );
    path = result.stdout.replace(/\n$/, "");
  } catch (e) {
    if ((e as { stderr?: string }).stderr?.includes("-1743"))
      throw new Error(
        "Allow Raycast to control Finder in System Settings → Privacy & Security → Automation.",
      );
    throw new Error(
      "Cannot read Finder. Select a local folder and check Automation permission.",
    );
  }
  return directoryFor(path);
}
export function terminalArgs(
  mode: "tab" | "window" | "finder",
  directory?: string,
) {
  const args = ["--local-shell"];
  if (mode !== "window") args.push("--reuse-window");
  if (mode === "finder" && directory) {
    if (!isAbsolute(directory)) throw new Error("Invalid Finder path.");
    args.push("--dir=" + directory);
  }
  return args;
}
