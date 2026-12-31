import type { Metadata, Viewport } from "next";
import { spaceGrotesk } from "@/lib/fonts";
import { manrope } from "@/lib/landingFonts";
import { SITE } from "@/lib/site";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#fdfcfa",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: "Snap Me",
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
