import type { Metadata } from "next";
import "./globals.css";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { SyncPendingRecordings } from "@/components/SyncPendingRecordings";

export const metadata: Metadata = {
  title: "Aria — Voice notes with attribution",
  description: "Record, transcribe, and get summaries with speaker attribution",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-gray-50">
        <ConvexClientProvider>
          <SyncPendingRecordings />
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
