"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { bookAppointment, getAvailableSlots } from "@/app/actions/appointments";
import {
  MAX_DAYS_AHEAD,
  MAX_TEETH,
  PROFESSIONALS,
  SERVICES,
  addDays,
  formatDuration,
  formatMinutes,
  isWorkingDay,
  nowInSantiago,
  serviceDuration,
  type ProfessionalId,
} from "@/lib/agenda";

const dayFmt = new Intl.DateTimeFormat("es-CL", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function formatDay(d: string) {
  const t = dayFmt.format(new Date(`${d}T00:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function upcomingWorkingDays(): string[] {
  const today = nowInSantiago().date;
  const days: string[] = [];
  for (let i = 0; i <= MAX_DAYS_AHEAD && days.length < 30; i++) {
    const d = addDays(today, i);
    if (isWorkingDay(d)) days.push(d);
  }
  return days;
}

export function BookingForm() {
  const [professional, setProfessional] = useState<ProfessionalId | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [teeth, setTeeth] = useState(1);
  const [date, setDate] = useState<string | null>(null);
  const [slotsState, setSlotsState] = useState<{ key: string; slots: number[] } | null>(null);
  const [pick, setPick] = useState<{ key: string; start: number } | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingSlots, startLoading] = useTransition();
  const [booking, startBooking] = useTransition();
  const [refresh, setRefresh] = useState(0);

  const days = useMemo(() => upcomingWorkingDays(), []);
  const service = SERVICES.find((s) => s.id === serviceId) ?? null;
  const duration = service ? serviceDuration(service, teeth) : 0;

  // Los horarios y la hora elegida solo valen para la combinación actual de profesional/prestación/día.
  const key = `${professional}|${serviceId}|${teeth}|${date}|${refresh}`;
  const slots = slotsState?.key === key ? slotsState.slots : null;
  const start = pick?.key === key ? pick.start : null;
  const setStart = (s: number) => setPick({ key, start: s });

  useEffect(() => {
    if (!professional || !serviceId || !date) return;
    let cancelled = false;
    startLoading(async () => {
      const res = await getAvailableSlots({ professional, service: serviceId, teeth, date });
      if (cancelled) return;
      setSlotsState({ key, slots: res.slots });
      setError(res.error ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [professional, serviceId, teeth, date, key]);

  function confirm() {
    if (!professional || !serviceId || !date || start === null) return;
    setError(null);
    startBooking(async () => {
      const res = await bookAppointment({ professional, service: serviceId, teeth, date, start, notes });
      if (res.ok) {
        setSuccess(res.message);
      } else {
        setError(res.error);
        setRefresh((n) => n + 1);
      }
    });
  }

  function reset() {
    setProfessional(null);
    setServiceId(null);
    setTeeth(1);
    setDate(null);
    setNotes("");
    setSuccess(null);
    setError(null);
  }

  if (success) {
    return (
      <div className="card text-center">
        <div className="text-4xl">✅</div>
        <h2 className="mt-2 text-xl font-semibold">¡Hora agendada!</h2>
        <p className="mt-1 text-slate-600">
          {service?.name}
          {service?.perTooth ? ` (${teeth} ${teeth === 1 ? "muela" : "muelas"})` : ""} con el{" "}
          {professional && PROFESSIONALS[professional].name.toLowerCase()}.
        </p>
        <p className="text-slate-600">{success}</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/mis-horas" className="btn">Ver mis horas</Link>
          <button onClick={reset} className="btn-secondary">Agendar otra</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="card">
        <h2 className="font-semibold">1. ¿Con quién quieres atenderte?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(Object.keys(PROFESSIONALS) as ProfessionalId[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setProfessional(p);
                setServiceId(null);
                setTeeth(1);
              }}
              className={`rounded-xl border p-4 text-left transition ${
                professional === p ? "border-teal-600 bg-teal-50 ring-2 ring-teal-600/20" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="font-medium">{PROFESSIONALS[p].name}</div>
              <div className="text-sm text-slate-500">{PROFESSIONALS[p].description}</div>
            </button>
          ))}
        </div>
      </section>

      {professional && (
        <section className="card">
          <h2 className="font-semibold">2. Prestación</h2>
          <div className="mt-3 space-y-2">
            {SERVICES.filter((s) => s.professional === professional).map((s) => (
              <label
                key={s.id}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm ${
                  serviceId === s.id ? "border-teal-600 bg-teal-50" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span className="flex items-center gap-2">
                  <input type="radio" name="service" checked={serviceId === s.id} onChange={() => setServiceId(s.id)} className="accent-teal-700" />
                  {s.name}
                </span>
                <span className="text-slate-500">
                  {formatDuration(s.minutes)}
                  {s.perTooth ? " por muela" : ""}
                </span>
              </label>
            ))}
          </div>
          {service?.perTooth && (
            <label className="mt-4 flex items-center gap-3 text-sm">
              ¿Cuántas muelas?
              <select value={teeth} onChange={(e) => setTeeth(Number(e.target.value))} className="input w-auto">
                {Array.from({ length: MAX_TEETH }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <span className="text-slate-500">Duración total: {formatDuration(duration)}</span>
            </label>
          )}
        </section>
      )}

      {service && (
        <section className="card">
          <h2 className="font-semibold">3. Día</h2>
          <p className="text-sm text-slate-500">Lunes a viernes. Duración de tu atención: {formatDuration(duration)}.</p>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
            {days.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDate(d)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-sm ${
                  date === d ? "border-teal-600 bg-teal-700 text-white" : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                {formatDay(d)}
              </button>
            ))}
          </div>
        </section>
      )}

      {service && date && (
        <section className="card">
          <h2 className="font-semibold">4. Hora</h2>
          {loadingSlots || slots === null ? (
            <p className="mt-3 text-sm text-slate-500">Buscando horarios disponibles…</p>
          ) : slots.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No quedan horarios para esta prestación ese día. Prueba con otro día.</p>
          ) : (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStart(s)}
                  className={`rounded-lg border px-2 py-2 text-sm ${
                    start === s ? "border-teal-600 bg-teal-700 text-white" : "border-slate-200 hover:border-teal-600"
                  }`}
                >
                  {formatMinutes(s)}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {start !== null && service && date && (
        <section className="card space-y-3">
          <h2 className="font-semibold">5. Confirmar</h2>
          <p className="text-sm">
            <b>{service.name}</b>
            {service.perTooth ? ` (${teeth} ${teeth === 1 ? "muela" : "muelas"})` : ""} el{" "}
            {formatDay(date)} de{" "}
            <b>{formatMinutes(start)}</b> a <b>{formatMinutes(start + duration)}</b>.
          </p>
          <label className="block text-sm">
            Comentario <span className="text-slate-400">(opcional)</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} className="input mt-1" />
          </label>
          <button onClick={confirm} disabled={booking} className="btn">
            {booking ? "Agendando…" : "Confirmar hora"}
          </button>
        </section>
      )}
    </div>
  );
}
