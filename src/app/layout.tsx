import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EgoTECH PDF Studio — Your PDF workspace",
  description:
    "Open and explore PDF documents in a private, browser-based workspace. Your files stay on your device.",
  applicationName: "EgoTECH PDF Studio",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions may attach attributes to <html> before hydration.
    // Keep the warning suppression scoped to this root element only.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
