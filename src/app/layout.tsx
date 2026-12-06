import type { Metadata } from "next";
import "./globals.css";

import { Zen_Kaku_Gothic_New } from "next/font/google";

const zen = Zen_Kaku_Gothic_New({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-zen-kaku-gothic-new",
});

export const metadata: Metadata = {
  title: "V.Dao",
  description: "Portfolio Site",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className='h-svh w-full antialiased'>
      <body className={`h-svh w-full bg-background text-foreground font-zen ${zen.variable}`}>{children}</body>
    </html>
  );
}
