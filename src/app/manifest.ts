import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DriveIQ — Smart Vehicle Tracker",
    short_name: "DriveIQ",
    description:
      "Smart Vehicle Ownership Tracker, EV vs ICE TCO Analytics & AI Maintenance Assistant",
    start_url: "/",
    display: "standalone",
    background_color: "#090d16",
    theme_color: "#090d16",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
