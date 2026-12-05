import { cancelAppointment } from "@/app/actions/appointments";
import { PROFESSIONALS, formatMinutes, serviceLabel } from "@/lib/agenda";
import type { AppointmentRow } from "@/lib/appointments";

const dateFmt = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formatDate(date: string) {
  const t = dateFmt.format(new Date(`${date}T00:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function AppointmentItem({ a, showPatient = false, showDate = true }: { a: AppointmentRow; showPatient?: boolean; showDate?: boolean }) {
  const cancelled = a.status === "cancelada";
  return (
    <li className={`flex flex-wrap items-center justify-between gap-3 py-3 ${cancelled ? "opacity-50" : ""}`}>
      <div>
        <div className="font-medium">
          {formatMinutes(a.start)}–{formatMinutes(a.end)} · {serviceLabel(a.service, a.teeth)}
        </div>
        <div className="text-sm text-slate-500">
          {showDate && <span>{formatDate(a.date)} · </span>}
          {PROFESSIONALS[a.professional]?.name}
          {showPatient && ` · ${a.patientName} (${a.patientEmail}${a.patientPhone ? `, ${a.patientPhone}` : ""})`}
          {cancelled && " · Cancelada"}
        </div>
      </div>
      {!cancelled && a.isFuture && (
        <form action={cancelAppointment}>
          <input type="hidden" name="id" value={a.id} />
          <button className="btn-secondary py-1.5! text-red-700!">Cancelar</button>
        </form>
      )}
    </li>
  );
}
