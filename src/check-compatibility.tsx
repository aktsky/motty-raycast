import { Action, ActionPanel, Detail } from "@raycast/api";
import { version } from "../package.json";
import { useReport } from "./components/CompatibilityView";
import { diagnostics } from "./services/compatibility";
import { releases } from "./config/compatibility";
export default function CheckCompatibility() {
  const { report, refresh, fallback } = useReport("all");
  if (!report) return fallback;
  const rows = diagnostics(report, version);
  const copy = rows.map(([k, v]) => k + ": " + v).join("\n");
  const markdown = [
    "# Motty Compatibility",
    report.app
      ? "Application　" +
        report.app.path.replace(
          /[^a-zA-Z0-9 .\/\-_]/g,
          (c) => "&#" + c.codePointAt(0) + ";",
        )
      : "",
    ...rows.map(([k, v]) => "**" + k + "**　" + v),
    "Availability checks version and database requirements only. No remote connection is made. Finder may require Automation permission.",
  ].join("\n\n");
  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Diagnostics" content={copy} />
          {refresh}
          <Action.OpenInBrowser title="View Motty Releases" url={releases} />
        </ActionPanel>
      }
    />
  );
}
