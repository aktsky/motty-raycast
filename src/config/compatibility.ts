export const bundleId = "dev.motty.app";
export const releases = "https://github.com/t8y2/motty/releases/latest";
export const verified = ["0.5.19", "0.5.22"];
const minimum = "0.5.19";
export const requirements = {
  search: { title: "Search Hosts", minimum, database: true },
  quick: { title: "Quick Connect", minimum, database: true },
  tab: { title: "Open Terminal", minimum, database: false },
  window: { title: "New Terminal Window", minimum, database: false },
  finder: { title: "Open Finder Directory in Motty", minimum, database: false },
};
export type Feature = keyof typeof requirements;
