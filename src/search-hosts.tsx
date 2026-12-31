import { Action, ActionPanel, List, Icon, Color } from "@raycast/api";
import { useReport } from "./components/CompatibilityView";
import { endpoint } from "./hosts";
import { start } from "./actions";
export default function SearchHosts() {
  const { report, refresh: reload, fallback, problem } = useReport("search");
  if (!report || problem) return fallback;
  const hosts = report.hosts;
  return (
    <List searchBarPlaceholder="Search names, users, addresses, groups, or tags…">
      {hosts.map((h) => (
        <List.Item
          key={h.id}
          id={h.id}
          title={h.label || h.address}
          subtitle={endpoint(h)}
          keywords={[
            h.address,
            h.user,
            String(h.port),
            h.folder,
            h.protocol,
            ...h.tags,
          ]}
          icon={{
            source: h.protocol === "ssh" ? Icon.Terminal : Icon.Desktop,
            tintColor: h.protocol === "ssh" ? Color.Green : Color.Blue,
          }}
          accessories={[{ text: h.folder }, { tag: h.protocol.toUpperCase() }]}
          actions={
            <ActionPanel>
              <Action
                title="Connect in Motty"
                icon={Icon.Plug}
                onAction={() => start("search", () => h)}
              />
              <Action.CopyToClipboard
                title="Copy Address"
                content={h.address}
              />
              {reload}
            </ActionPanel>
          }
        />
      ))}
      <List.EmptyView
        title={hosts.length ? "No Matching Hosts" : "No Saved SSH or RDP Hosts"}
        description={
          hosts.length
            ? "Try a different name or address."
            : "Save a host in Motty, then refresh."
        }
        actions={<ActionPanel>{reload}</ActionPanel>}
      />
    </List>
  );
}
