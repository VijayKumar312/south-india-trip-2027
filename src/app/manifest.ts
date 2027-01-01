import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "South India by road, 2027",
    short_name: "South India",
    description: "The route, the days, the costs and the checklist for our road trip.",
    start_url: "/",
    display: "standalone",
    background_color: "#11475a",
    theme_color: "#045a3c",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add an expense", url: "/#costs" },
      { name: "See the days", url: "/#days" },
      { name: "See our places", url: "/places" },
    ],
  };
}
