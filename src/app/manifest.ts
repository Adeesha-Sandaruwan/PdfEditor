import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EgoTECH PDF Studio",
    short_name: "PDF Studio",
    description: "A private, browser-based PDF workspace.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0c12",
    theme_color: "#0b0c12",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
