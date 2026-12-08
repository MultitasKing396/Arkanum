import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arkanum — Ein Abenteuer im Königreich Artemis",
  description: "Ein erzählerisches Fantasy-Rollenspiel. Beginne dein Abenteuer in Aurelion.",
  applicationName: "Arkanum",
  manifest: "./manifest.webmanifest",
  icons: { icon: "./icon.svg", apple: "./apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Arkanum", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  userScalable: true,
  viewportFit: "cover",
  themeColor: "#111112",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="de"><body>{children}</body></html>;
}
