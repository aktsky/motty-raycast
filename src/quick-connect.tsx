import { useReport } from "./components/CompatibilityView";
import { Action, ActionPanel, Form, Icon } from "@raycast/api";
import { parseInput, type Protocol } from "./hosts";
import { start } from "./actions";
export default function QuickConnect() {
  const { report, problem, fallback } = useReport("quick");
  if (!report || problem) return fallback;
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Connect in Motty"
            icon={Icon.Plug}
            onSubmit={(values: { target: string; protocol: Protocol }) =>
              start("quick", () => parseInput(values.target, values.protocol))
            }
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="target"
        title="Destination"
        placeholder="user@host:2222"
        autoFocus
        info="Use brackets around IPv6 addresses. Never enter passwords."
      />
      <Form.Dropdown id="protocol" title="Protocol" defaultValue="ssh">
        <Form.Dropdown.Item value="ssh" title="SSH" />
        <Form.Dropdown.Item value="rdp" title="RDP" />
      </Form.Dropdown>
      <Form.Description text="SSH defaults to port 22. RDP requires a username and defaults to 3389. An ssh:// or rdp:// prefix overrides the menu. Motty handles authentication." />
    </Form>
  );
}
