import { Action, ActionPanel, List, Icon, Color } from "@raycast/api";
import { useEffect, useState } from "react";
import { endpoint, loadHosts, type Host } from "./hosts";
import { start } from "./actions";
export default function SearchHosts() {
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loadHosts()
      .then((items) => {
        if (active) setHosts(items);
      })
      .catch((e) => {
        if (active) {
          setHosts([]);
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const reload = (
    <Action
      title="Refresh Hosts"
      icon={Icon.ArrowClockwise}
      shortcut={{ modifiers: ["cmd"], key: "r" }}
      onAction={() => refresh((x) => x + 1)}
    />
  );
  return (
    <List
      isLoading={loading}
      searchBarPlaceholder="Search names, users, addresses, groups, or tags…"
    >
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
                onAction={() => start(() => h)}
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
      {!loading && (
        <List.EmptyView
          title={
            error
              ? "Cannot Load Hosts"
              : hosts.length
                ? "No Matching Hosts"
                : "No Saved SSH or RDP Hosts"
          }
          description={
            error ||
            (hosts.length
              ? "Try a different name or address."
              : "Save a host in Motty, then refresh.")
          }
          actions={<ActionPanel>{reload}</ActionPanel>}
        />
      )}
    </List>
  );
}
