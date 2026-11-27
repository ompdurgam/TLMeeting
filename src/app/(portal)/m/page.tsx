import type { Metadata, Viewport } from "next";
import { colors } from "@/theme/colors";
import MobileApp from "@/features/mobile/MobileApp";

export const metadata: Metadata = { title: "TL Mobile · Department Officer" };
export const viewport: Viewport = { themeColor: colors.light.primary600 };

export default function Page() {
  return <MobileApp />;
}
