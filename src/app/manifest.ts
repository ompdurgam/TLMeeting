import type { MetadataRoute } from "next";
import { colors } from "@/theme/colors";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "TL Meeting Management Portal", short_name: "TL Portal", start_url: "/", display: "standalone", background_color: colors.light.bgCanvas, theme_color: colors.light.primary600, icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }] };
}
