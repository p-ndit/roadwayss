import "./globals.css";

export const metadata = {
  title: "Roadways — Safar Mein Saath",
  description: "A Roadways night journey experience.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
