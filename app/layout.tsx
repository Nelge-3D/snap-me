import type { Metadata, Viewport } from "next";
import { spaceGrotesk } from "@/lib/fonts";
import { manrope } from "@/lib/landingFonts";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#ff6b35",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://snap-me-omega.vercel.app"),
  appleWebApp: { capable: true, title: "Snap Me", statusBarStyle: "default" },
  title: "Snap Me - apprends l'anglais avec tes photos",
  description:
    "Photographie un objet autour de toi, apprends son nom en anglais, entends-le prononcer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${manrope.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
