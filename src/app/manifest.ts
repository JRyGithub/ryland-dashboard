import type { MetadataRoute } from "next";

const manifest = (): MetadataRoute.Manifest => ({
  name: "Ryland Family Dashboard",
  short_name: "Dashboard",
  description: "Household income, expenditure, bills, and todos.",
  start_url: "/",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#f5423d",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    {
      src: "/icons/icon-512-maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
});

export default manifest;
