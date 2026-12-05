import Link from "next/link";
import { AppointmentItem } from "@/components/AppointmentList";
import { appointmentsForUser } from "@/lib/appointments";
import { requireUser } from "@/lib/session";

export default async function MisHorasPage() {
  const user = await requireUser();
  const all = await appointmentsForUser(user.id);
  const upcoming = all.filter((a) => a.isFuture && a.status === "confirmada").reverse();
  const past = all.filter((a) => !(a.isFuture && a.status === "confirmada"));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Mis horas</h1>
        <Link href="/agendar" className="btn">Agendar nueva</Link>
      </div>
      <section className="card">
        <h2 className="font-semibold">Próximas</h2>
        {upcoming.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No tienes horas agendadas.</p>
        ) : (
          <ul className="divide-y divide-slate-100">{upcoming.map((a) => <AppointmentItem key={a.id} a={a} />)}</ul>
        )}
      </section>
      {past.length > 0 && (
        <section className="card">
          <h2 className="font-semibold">Historial</h2>
          <ul className="divide-y divide-slate-100">{past.map((a) => <AppointmentItem key={a.id} a={a} />)}</ul>
        </section>
      )}
    </div>
  );
}
