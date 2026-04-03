import React from "react";

export const metadata = {
  title: "Laadmaar Admin",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
