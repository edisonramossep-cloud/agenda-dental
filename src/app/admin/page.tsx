import { AppointmentItem, formatDate } from "@/components/AppointmentList";
import { PROFESSIONALS, isIsoDate, nowInSantiago, type ProfessionalId } from "@/lib/agenda";
import { appointmentsForDay } from "@/lib/appointments";
import { requireAdmin } from "@/lib/session";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { fecha } = await searchParams;
  const date = typeof fecha === "string" && isIsoDate(fecha) ? fecha : nowInSantiago().date;
  const rows = await appointmentsForDay(date);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Agenda clínica</h1>
          <p className="text-slate-500">{formatDate(date)}</p>
        </div>
        <form className="flex gap-2">
          <input type="date" name="fecha" defaultValue={date} className="input w-auto" />
          <button className="btn">Ver día</button>
        </form>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {(Object.keys(PROFESSIONALS) as ProfessionalId[]).map((p) => {
          const list = rows.filter((r) => r.professional === p);
          return (
            <section key={p} className="card">
              <h2 className="font-semibold">{PROFESSIONALS[p].name}</h2>
              {list.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Sin horas este día.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {list.map((a) => <AppointmentItem key={a.id} a={a} showPatient showDate={false} />)}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
