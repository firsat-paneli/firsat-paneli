import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.firsatradari.app",
  appName: "Fırsat Radarı",
  webDir: "out",
  backgroundColor: "#F5F7FB",
  plugins: { LocalNotifications: { smallIcon: "ic_stat_radar", iconColor: "#2F5BEA" } },
};

export default config;
