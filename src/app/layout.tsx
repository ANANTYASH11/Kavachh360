import type { Metadata } from "next";
import { Anton, Barlow, Barlow_Condensed } from "next/font/google";
import { siteConfig } from "@/lib/site-config";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/CartDrawer";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: ["400"],
});

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "600"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["700"],
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.companyName}: night on your site`,
    template: `%s | ${siteConfig.companyName}`,
  },
  description: `Rent cameras, solar poles and site WiFi until your building is done in ${siteConfig.serviceArea}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${barlow.variable} ${barlowCondensed.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#050a12] text-white">
        <CartProvider>
          {children}
          <CartDrawer />
          <ConsentAnalytics />
        </CartProvider>
      </body>
    </html>
  );
}
