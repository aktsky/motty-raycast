import semver from "semver";
import {
  requirements,
  verified,
  type Feature,
} from "../config/compatibility.ts";
import { type Installation } from "./motty.ts";
import {
  loadHosts,
  DatabaseError,
  databaseMessages,
  type Host,
} from "./database.ts";

export type Report = {
  app?: Installation;
  db: keyof typeof databaseMessages | "ready" | "skipped";
  hosts: Host[];
};
export function issue(report: Report, feature: Feature) {
  const rule = requirements[feature];
  if (!report.app)
    return {
      title: "Motty Not Installed",
      message: "Download Motty and move it to Applications.",
      action: "Download Motty",
    };
  const v = report.app.version;
  if (!v)
    return {
      title: "Cannot Read Motty Version",
      message: "Check your installation or reinstall Motty.",
      action: "Download Motty",
    };
  if (semver.lt(v, rule.minimum))
    return {
      title: "Motty Update Required",
      message: `Installed ${v} · Requires ${rule.minimum} or later.`,
      action: "Update Motty",
    };
  if (rule.database && report.db !== "ready")
    return {
      title: "Host Database Unavailable",
      message:
        report.db === "skipped"
          ? "Run the compatibility check."
          : databaseMessages[report.db],
      action: null,
    };
}
export async function assess(
  app: Installation | undefined,
  feature: Feature | "all",
  read = loadHosts,
): Promise<Report> {
  const report: Report = { app, db: "skipped", hosts: [] };
  const features: Feature[] =
    feature === "all" ? (Object.keys(requirements) as Feature[]) : [feature];
  const version = app?.version;
  if (
    version &&
    features.some(
      (f) =>
        requirements[f].database &&
        semver.gte(version, requirements[f].minimum),
    )
  ) {
    try {
      report.hosts = await read();
      report.db = "ready";
    } catch (e) {
      report.db = e instanceof DatabaseError ? e.code : "access";
    }
  }
  return report;
}
export function diagnostics(report: Report, extensionVersion: string) {
  const v = report.app?.version;
  const rows = [
    ["Extension", extensionVersion],
    ["Motty", report.app ? (v ?? "Unknown version") : "Not installed"],
    [
      "Version coverage",
      !v
        ? "Unknown"
        : verified.includes(v)
          ? "Previously checked"
          : "Not yet tested",
    ],
    [
      "Database",
      report.db === "ready"
        ? "Readable · compatible schema"
        : report.db === "skipped"
          ? "Not checked"
          : databaseMessages[report.db],
    ],
  ];
  for (const key of Object.keys(requirements) as Feature[]) {
    const rule = requirements[key];
    rows.push([
      rule.title + " (≥ " + rule.minimum + ")",
      issue(report, key)?.title ?? "Available",
    ]);
  }
  return rows;
}
