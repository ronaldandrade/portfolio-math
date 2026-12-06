import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./home.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { ThemeProvider } from "./components/ThemeProvider";

// Monoespaçadas do blog: Plex para leitura, JetBrains para títulos
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

// Fontes da bancada técnica (Home de portfólio e Laboratório)
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-lab-display",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-lab-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ronald Andrade | Visão Computacional, Dados e IA",
  description:
    "Portfólio técnico de Ronald Andrade: visão computacional aplicada, machine learning, experimentos interativos e artigos técnicos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    /* ADICIONE suppressHydrationWarning AQUI NA TAG HTML */
    <html
      lang="pt-BR"
      className={`${plex.variable} ${jetbrains.variable} ${archivo.variable} ${plexSans.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased flex flex-col min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <Navbar />
          <main className="flex-grow flex flex-col items-center w-full">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
