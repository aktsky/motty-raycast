import { Action, ActionPanel, Detail, Icon, List } from "@raycast/api";
import { useEffect, useState } from "react";
import { inspect } from "../actions";
import { releases, type Feature } from "../config/compatibility";
import { issue, type Report } from "../services/compatibility";

export function useReport(feature: Feature | "all") {
  const [report, setReport] = useState<Report>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    inspect(feature)
      .then((result) => {
        if (active) setReport(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [feature, revision]);
  const retry = () => {
    setReport(undefined);
    setFailed(false);
    setRevision((n) => n + 1);
  };
  const refresh = (
    <Action
      title={feature === "search" ? "Refresh Hosts" : "Check Again"}
      icon={Icon.ArrowClockwise}
      shortcut={{ modifiers: ["cmd"], key: "r" }}
      onAction={retry}
    />
  );
  const problem = failed
    ? {
        title: "Cannot Locate Motty",
        message: "Check your application installation and try again.",
        action: null,
      }
    : report && feature !== "all"
      ? issue(report, feature)
      : undefined;
  const fallback = problem ? (
    <List>
      <List.EmptyView
        icon={Icon.ExclamationMark}
        title={problem.title}
        description={problem.message}
        actions={
          <ActionPanel>
            {problem.action && (
              <Action.OpenInBrowser title={problem.action} url={releases} />
            )}
            {refresh}
          </ActionPanel>
        }
      />
    </List>
  ) : (
    <Detail isLoading markdown="Checking Motty…" />
  );
  return { report, refresh, fallback, problem };
}
