import { closeMainWindow, showToast, Toast, popToRoot } from "@raycast/api";
import { connect, type Target } from "./hosts";
export async function start(target: () => Target) {
  try {
    await connect(target());
    await closeMainWindow();
    await popToRoot();
  } catch (e) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Could not start connection",
      message: e instanceof Error ? e.message : "Try again.",
    });
  }
}
