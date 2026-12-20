import type { Metadata } from "next";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/public-sans";
import "./globals.css";
import { themeScript } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: { default: "PermitKo", template: "%s | PermitKo" },
  description: "Apply for or renew your business permit online with the Cabuyao City Business Permits and Licensing Office.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink">{children}</body>
    </html>
  );
}
