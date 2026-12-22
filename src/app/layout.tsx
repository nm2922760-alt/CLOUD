import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });
export const metadata: Metadata = {
  title: "CLOUD | Daily Planner",
  description: "نظّم يومك ومهامك وملاحظاتك في مكان واحد",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl" suppressHydrationWarning><body className={cairo.variable}>{children}</body></html>;
}
