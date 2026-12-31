import {
  closeMainWindow,
  getApplications,
  open,
  popToRoot,
  showToast,
  Toast,
} from "@raycast/api";
import { bundleId, releases, type Feature } from "./config/compatibility";
import { checkSelection, launchArgs, type Target, type Host } from "./hosts";
import { assess, issue } from "./services/compatibility";
import { discover, launch } from "./services/motty";
import { finderDirectory, terminalArgs } from "./services/terminal";

export async function inspect(feature: Feature | "all") {
  const app = await discover(async () =>
    (await getApplications())
      .filter((a) => a.bundleId === bundleId)
      .map((a) => a.path),
  );
  return assess(app, feature);
}

async function execute(
  feature: Feature,
  prepare: (hosts: Host[]) => Promise<string[]>,
) {
  try {
    const report = await inspect(feature);
    const problem = issue(report, feature);
    if (problem) {
      await showToast({
        style: Toast.Style.Failure,
        title: problem.title,
        message: problem.message,
        primaryAction: problem.action
          ? {
              title: problem.action,
              onAction: async () => {
                await open(releases);
              },
            }
          : undefined,
      });
      return;
    }
    if (!report.app) return;
    const args = await prepare(report.hosts);
    await launch(report.app, args);
    await closeMainWindow();
    if (feature === "search" || feature === "quick") await popToRoot();
  } catch (e) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Could Not Open Motty",
      message: e instanceof Error ? e.message : "Try again.",
    });
  }
}

export function start(feature: "search" | "quick", target: () => Target) {
  return execute(feature, async (hosts) => {
    const t = target();
    const args = launchArgs(t);
    checkSelection(t, hosts);
    return args;
  });
}
export function terminal(mode: "tab" | "window" | "finder") {
  return execute(mode, async () =>
    terminalArgs(mode, mode === "finder" ? await finderDirectory() : undefined),
  );
}
