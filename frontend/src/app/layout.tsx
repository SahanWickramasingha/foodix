import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/layout/site-header";
import { LiveCatalog } from "@/components/menu/live-catalog";
import SiteFooter from "@/components/layout/site-footer";

export const metadata: Metadata = {
  title: "Foodix | Good Food, Good Mood",
  description: "A premium food ordering experience built with Next.js and Tailwind CSS.",
  icons: { icon: "/images/brands/foodix.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LiveCatalog>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </LiveCatalog>
      </body>
    </html>
  );
}
