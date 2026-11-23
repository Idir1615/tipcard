import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Insidy NFC",
  description: "Cartes NFC et QR codes vers vos avis Google et votre site",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
