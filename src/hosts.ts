import { isIP } from "node:net";
import {
  ports,
  type Host,
  type Target,
  type Protocol,
} from "./services/database.ts";
export {
  loadHosts,
  type Host,
  type Target,
  type Protocol,
} from "./services/database.ts";
export function endpoint(t: Target) {
  const host = t.address.includes(":") ? "[" + t.address + "]" : t.address;
  return (t.user ? t.user + "@" : "") + host + ":" + t.port;
}

export function parseInput(input: string, protocol: Protocol): Target {
  const raw = input.trim();
  const match =
    /^(?:(ssh|rdp):\/\/)?(?:([^@:\s/]+)@)?(\[[^\]]+\]|[^@:\s/]+)(?::([0-9]{1,5}))?\/?$/i.exec(
      raw,
    );
  if (!match)
    throw new Error(
      "Use [user@]host[:port] or user@[IPv6]:port. Do not include passwords.",
    );
  const [, scheme, user = "", host, port] = match;
  if (scheme) protocol = scheme.toLowerCase() as Protocol;
  const target = {
    protocol,
    user,
    address: host.startsWith("[") ? host.slice(1, -1) : host,
    port: port ? Number(port) : ports[protocol],
  };
  launchArgs(target);
  return target;
}
export function launchArgs(t: Target): string[] {
  if (
    !Object.hasOwn(ports, t.protocol) ||
    !Number.isInteger(t.port) ||
    t.port < 1 ||
    t.port > 65535
  )
    throw new Error("Use a port between 1 and 65535.");
  if (
    !isIP(t.address) &&
    (!/^[a-z0-9_][a-z0-9_.-]{0,252}$/i.test(t.address) ||
      /^[\d.]+$/.test(t.address))
  )
    throw new Error("Invalid hostname or IP address.");
  if (t.user && !/^[\p{L}\p{N}_.\\$+@-]+$/u.test(t.user))
    throw new Error("Unsupported username. Do not include a password.");
  if (t.protocol === "rdp") {
    if (!t.user) throw new Error("Enter the RDP username, e.g. user@host.");
    return [
      "rdp://" +
        encodeURIComponent(t.user) +
        "@" +
        endpoint({ ...t, user: "" }),
    ];
  }
  if (t.user.startsWith("-")) throw new Error("Invalid SSH username.");
  return ["ssh", endpoint(t)];
}

export function checkSelection(t: Target, hosts: Host[]) {
  const matches = hosts.filter(
    (h) =>
      h.protocol === t.protocol &&
      h.address.toLowerCase() === t.address.toLowerCase() &&
      h.port === t.port &&
      (!t.user || h.user === t.user),
  );
  if (matches.length > 1)
    throw new Error(
      t.user
        ? "Multiple profiles match. Choose the profile in Motty."
        : "Multiple profiles match. Specify a username.",
    );
  if ("id" in t && matches[0]?.id !== t.id)
    throw new Error("This host changed. Refresh the list.");
}
