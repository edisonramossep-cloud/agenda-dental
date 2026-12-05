// Reglas de la agenda. Archivo sin dependencias de servidor: se usa también en el navegador.

export type ProfessionalId = "ortodoncista" | "implantologo";

export const PROFESSIONALS: Record<ProfessionalId, { name: string; description: string }> = {
  ortodoncista: { name: "Ortodoncista", description: "Controles, instalación y retiro de brackets" },
  implantologo: { name: "Implantólogo", description: "Implantes y cirugías de terceros molares" },
};

export type Service = {
  id: string;
  professional: ProfessionalId;
  name: string;
  minutes: number; // duración (por muela si perTooth)
  perTooth?: boolean;
};

export const SERVICES: Service[] = [
  { id: "control_ortodoncia", professional: "ortodoncista", name: "Control de ortodoncia", minutes: 15 },
  { id: "instalacion_brackets", professional: "ortodoncista", name: "Instalación de brackets", minutes: 45 },
  { id: "retiro_brackets", professional: "ortodoncista", name: "Retiro de brackets", minutes: 45 },
  { id: "control_implantologia", professional: "implantologo", name: "Control de implantología", minutes: 15 },
  { id: "cirugia_implante", professional: "implantologo", name: "Cirugía de implante", minutes: 120 },
  { id: "retiro_tercer_molar", professional: "implantologo", name: "Cirugía de retiro de tercer molar", minutes: 45, perTooth: true },
];

export const MAX_TEETH = 4;

export const TIME_ZONE = "America/Santiago";
export const OPEN_MIN = 10 * 60 + 30; // 10:30
export const CLOSE_MIN = 19 * 60; // 19:00
export const SLOT_STEP = 15; // las horas comienzan cada 15 minutos
export const MAX_DAYS_AHEAD = 90;

export function getService(id: string): Service | undefined {
  return SERVICES.find((s) => s.id === id);
}

export function serviceDuration(service: Service, teeth = 1): number {
  return service.perTooth ? service.minutes * teeth : service.minutes;
}

export function serviceLabel(serviceId: string, teeth = 1): string {
  const s = getService(serviceId);
  if (!s) return serviceId;
  return s.perTooth ? `${s.name} (${teeth} ${teeth === 1 ? "muela" : "muelas"})` : s.name;
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h} h ${m} min`;
  if (h) return `${h} ${h === 1 ? "hora" : "horas"}`;
  return `${m} min`;
}

/** "YYYY-MM-DD" válido */
export function isIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Lunes a viernes */
export function isWorkingDay(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Fecha y minutos actuales en Santiago. */
export function nowInSantiago(now = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export type Interval = { start: number; end: number }; // minutos desde las 00:00 del día local

/**
 * Horas de inicio disponibles para una duración dada, respetando:
 * horario de atención, que la atención termine a más tardar a las 19:00,
 * que no se cruce con otras horas ocupadas y que no esté en el pasado.
 */
export function availableStarts(opts: {
  date: string;
  duration: number;
  busy: Interval[];
  today: string;
  nowMinutes: number;
}): number[] {
  const { date, duration, busy, today, nowMinutes } = opts;
  if (!isIsoDate(date) || !isWorkingDay(date)) return [];
  if (date < today || date > addDays(today, MAX_DAYS_AHEAD)) return [];
  const result: number[] = [];
  for (let start = OPEN_MIN; start + duration <= CLOSE_MIN; start += SLOT_STEP) {
    const end = start + duration;
    if (date === today && start <= nowMinutes) continue;
    if (busy.some((b) => start < b.end && b.start < end)) continue;
    result.push(start);
  }
  return result;
}

export function validateRequest(input: { professional: string; service: string; teeth: number }):
  | { ok: true; service: Service; teeth: number; duration: number }
  | { ok: false; error: string } {
  const service = getService(input.service);
  if (!service || service.professional !== input.professional) {
    return { ok: false, error: "La prestación no corresponde al profesional seleccionado." };
  }
  const teeth = service.perTooth ? input.teeth : 1;
  if (!Number.isInteger(teeth) || teeth < 1 || teeth > MAX_TEETH) {
    return { ok: false, error: `Indica entre 1 y ${MAX_TEETH} muelas.` };
  }
  return { ok: true, service, teeth, duration: serviceDuration(service, teeth) };
}
