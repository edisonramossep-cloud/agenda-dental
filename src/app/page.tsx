import Link from "next/link";
import { PROFESSIONALS, SERVICES, formatDuration, type ProfessionalId } from "@/lib/agenda";
import { getUser } from "@/lib/session";

export default async function Home() {
  const user = await getUser();
  return (
    <div className="space-y-10">
      <section className="text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Agenda tu hora dental en línea</h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">
          Reserva con nuestro ortodoncista o implantólogo. Elige la prestación y te mostramos solo los horarios
          donde cabe tu atención completa.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {user ? (
            <Link href="/agendar" className="btn">Agendar una hora</Link>
          ) : (
            <>
              <Link href="/registro" className="btn">Crear cuenta</Link>
              <Link href="/ingresar" className="btn-secondary">Ya tengo cuenta</Link>
            </>
          )}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        {(Object.keys(PROFESSIONALS) as ProfessionalId[]).map((p) => (
          <div key={p} className="card">
            <h2 className="text-xl font-semibold">{PROFESSIONALS[p].name}</h2>
            <p className="text-sm text-slate-500">{PROFESSIONALS[p].description}</p>
            <ul className="mt-4 divide-y divide-slate-100">
              {SERVICES.filter((s) => s.professional === p).map((s) => (
                <li key={s.id} className="flex justify-between py-2 text-sm">
                  <span>{s.name}</span>
                  <span className="text-slate-500">
                    {formatDuration(s.minutes)}
                    {s.perTooth ? " por muela" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
