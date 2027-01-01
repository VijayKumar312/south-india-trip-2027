import type { Metadata, Viewport } from "next";
import { Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Tamil, Anek_Telugu } from "next/font/google";
import "./globals.css";

// Anek is one family drawn for every script on this route.
const latin = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--f-latin", display: "swap" });
const te = Anek_Telugu({ subsets: ["telugu"], variable: "--f-te", display: "swap", preload: false });
const kn = Anek_Kannada({ subsets: ["kannada"], variable: "--f-kn", display: "swap", preload: false });
const ta = Anek_Tamil({ subsets: ["tamil"], variable: "--f-ta", display: "swap", preload: false });
const ml = Anek_Malayalam({ subsets: ["malayalam"], variable: "--f-ml", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "South India by road, 2027",
  description: "A road trip from Wanaparthy to Kanyakumari and home: the route on a map, a day planner, costs and a checklist.",
  appleWebApp: { capable: true, title: "South India", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#045a3c", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={[latin, te, kn, ta, ml].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
