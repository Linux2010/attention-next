import type { Metadata } from "next";
import "./globals.css";
import { RefineProvider } from "@/providers/refine-provider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Attention Next",
  description: "Agent product base built with Next.js and Prisma — declare a module, get the full stack",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <RefineProvider>{children}</RefineProvider>
        <Toaster />
      </body>
    </html>
  );
}
