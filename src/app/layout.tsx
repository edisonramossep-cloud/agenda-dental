import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { getUser } from "@/lib/session";
import { logout } from "@/app/actions/auth";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Agenda Dental",
  description: "Agenda tu hora con el ortodoncista o el implantólogo",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="text-lg font-semibold text-teal-800">
              🦷 Agenda Dental
            </Link>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {user ? (
                <>
                  <Link href="/agendar" className="rounded-md px-3 py-1.5 hover:bg-slate-100">Agendar</Link>
                  <Link href="/mis-horas" className="rounded-md px-3 py-1.5 hover:bg-slate-100">Mis horas</Link>
                  {user.isAdmin && (
                    <Link href="/admin" className="rounded-md px-3 py-1.5 hover:bg-slate-100">Agenda clínica</Link>
                  )}
                  <span className="hidden px-2 text-slate-500 sm:inline">{user.name}</span>
                  <form action={logout}>
                    <button className="btn-secondary py-1.5!">Salir</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/ingresar" className="btn-secondary py-1.5!">Ingresar</Link>
                  <Link href="/registro" className="btn py-1.5!">Crear cuenta</Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="py-6 text-center text-xs text-slate-500">
          Atención de lunes a viernes, 10:30 a 19:00 hrs.
        </footer>
      </body>
    </html>
  );
}
