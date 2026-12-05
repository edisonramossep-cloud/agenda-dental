import "server-only";
import { db } from "./db";
import { TIME_ZONE, type Interval, type ProfessionalId } from "./agenda";

/** Intervalos ocupados (en minutos locales) de un profesional y, opcionalmente, del paciente en un día. */
export async function busyIntervals(date: string, professional: ProfessionalId, userId?: number): Promise<Interval[]> {
  const { rows } = await db().query(
    `SELECT
       EXTRACT(EPOCH FROM ((starts_at AT TIME ZONE $3) - $1::date::timestamp)) / 60 AS start_min,
       EXTRACT(EPOCH FROM ((ends_at   AT TIME ZONE $3) - $1::date::timestamp)) / 60 AS end_min
     FROM appointments
     WHERE status = 'confirmada'
       AND (professional = $2 OR user_id = $4)
       AND starts_at < (($1::date + 1)::timestamp AT TIME ZONE $3)
       AND ends_at   > ($1::date::timestamp AT TIME ZONE $3)`,
    [date, professional, TIME_ZONE, userId ?? null],
  );
  return rows.map((r) => ({ start: Number(r.start_min), end: Number(r.end_min) }));
}

export type AppointmentRow = {
  id: number;
  professional: ProfessionalId;
  service: string;
  teeth: number;
  date: string; // YYYY-MM-DD local
  start: number; // minutos locales
  end: number;
  status: "confirmada" | "cancelada";
  isFuture: boolean;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string | null;
};

const SELECT_FIELDS = `
  a.id, a.professional, a.service, a.teeth, a.status,
  to_char(a.starts_at AT TIME ZONE $1, 'YYYY-MM-DD') AS date,
  EXTRACT(HOUR FROM a.starts_at AT TIME ZONE $1) * 60 + EXTRACT(MINUTE FROM a.starts_at AT TIME ZONE $1) AS start_min,
  EXTRACT(HOUR FROM a.ends_at AT TIME ZONE $1) * 60 + EXTRACT(MINUTE FROM a.ends_at AT TIME ZONE $1) AS end_min,
  a.starts_at > now() AS is_future`;

function mapRow(r: Record<string, unknown>): AppointmentRow {
  return {
    id: Number(r.id),
    professional: r.professional as ProfessionalId,
    service: String(r.service),
    teeth: Number(r.teeth),
    date: String(r.date),
    start: Number(r.start_min),
    end: Number(r.end_min),
    status: r.status as AppointmentRow["status"],
    isFuture: Boolean(r.is_future),
    patientName: r.name as string | undefined,
    patientEmail: r.email as string | undefined,
    patientPhone: r.phone as string | null | undefined,
  };
}

export async function appointmentsForUser(userId: number): Promise<AppointmentRow[]> {
  const { rows } = await db().query(
    `SELECT ${SELECT_FIELDS} FROM appointments a WHERE a.user_id = $2 ORDER BY a.starts_at DESC LIMIT 100`,
    [TIME_ZONE, userId],
  );
  return rows.map(mapRow);
}

export async function appointmentsForDay(date: string): Promise<AppointmentRow[]> {
  const { rows } = await db().query(
    `SELECT ${SELECT_FIELDS}, u.name, u.email, u.phone
     FROM appointments a JOIN users u ON u.id = a.user_id
     WHERE a.starts_at >= ($2::date::timestamp AT TIME ZONE $1)
       AND a.starts_at <  (($2::date + 1)::timestamp AT TIME ZONE $1)
     ORDER BY a.professional, a.starts_at`,
    [TIME_ZONE, date],
  );
  return rows.map(mapRow);
}
