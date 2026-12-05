import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "V.Dao",
  description: "Portfolio Site",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className='h-svh w-full antialiased'>
      <body className="h-svh w-full">{children}</body>
    </html>
  );
}
