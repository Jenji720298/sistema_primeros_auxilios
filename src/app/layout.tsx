import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistema Experto Difuso — Primeros Auxilios Escolares",
  description:
    "Prototipo académico de apoyo informativo en escenarios simulados de primeros auxilios escolares.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="cabecera">
          <nav className="nav">
            <span className="marca">Sistema Experto Difuso</span>
            <div className="enlaces">
              <Link href="/">Evaluar caso</Link>
              <Link href="/historial">Historial</Link>
            </div>
          </nav>
        </header>
        <main className="contenedor">{children}</main>
        <footer className="pie">
          Prototipo académico. No emite diagnósticos médicos ni sustituye la atención de salud.
        </footer>
      </body>
    </html>
  );
}
