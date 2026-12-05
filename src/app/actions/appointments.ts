"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { busyIntervals } from "@/lib/appointments";
import {
  TIME_ZONE,
  availableStarts,
  formatMinutes,
  isIsoDate,
  nowInSantiago,
  validateRequest,
  type ProfessionalId,
} from "@/lib/agenda";

type SlotsResult = { slots: number[]; error?: string };

export async function getAvailableSlots(input: {
  professional: string;
  service: string;
  teeth: number;
  date: string;
}): Promise<SlotsResult> {
  const user = await getUser();
  if (!user) return { slots: [], error: "Tu sesión expiró. Vuelve a ingresar." };
  const v = validateRequest(input);
  if (!v.ok) return { slots: [], error: v.error };
  if (!isIsoDate(input.date)) return { slots: [], error: "Fecha inválida." };
  const now = nowInSantiago();
  const busy = await busyIntervals(input.date, input.professional as ProfessionalId, user.id);
  return {
    slots: availableStarts({ date: input.date, duration: v.duration, busy, today: now.date, nowMinutes: now.minutes }),
  };
}

export type BookResult = { ok: true; message: string } | { ok: false; error: string };

export async function bookAppointment(input: {
  professional: string;
  service: string;
  teeth: number;
  date: string;
  start: number;
  notes?: string;
}): Promise<BookResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a ingresar." };
  const v = validateRequest(input);
  if (!v.ok) return v;
  if (!isIsoDate(input.date)) return { ok: false, error: "Fecha inválida." };

  // Se vuelve a calcular la disponibilidad en el servidor: nunca se confía en el navegador.
  const now = nowInSantiago();
  const busy = await busyIntervals(input.date, input.professional as ProfessionalId, user.id);
  const slots = availableStarts({ date: input.date, duration: v.duration, busy, today: now.date, nowMinutes: now.minutes });
  if (!slots.includes(input.start)) {
    return { ok: false, error: "Ese horario ya no está disponible. Elige otro." };
  }

  try {
    await db().query(
      `INSERT INTO appointments (user_id, professional, service, teeth, starts_at, ends_at, notes)
       VALUES ($1, $2, $3, $4,
         ($5::date::timestamp + make_interval(mins => $6)) AT TIME ZONE $8,
         ($5::date::timestamp + make_interval(mins => $7)) AT TIME ZONE $8,
         $9)`,
      [
        user.id,
        input.professional,
        v.service.id,
        v.teeth,
        input.date,
        input.start,
        input.start + v.duration,
        TIME_ZONE,
        input.notes?.trim().slice(0, 500) || null,
      ],
    );
  } catch (err) {
    // 23P01 = violación de la restricción de exclusión (dos reservas simultáneas)
    if ((err as { code?: string }).code === "23P01") {
      return { ok: false, error: "Alguien acaba de tomar ese horario. Elige otro." };
    }
    throw err;
  }

  revalidatePath("/mis-horas");
  return {
    ok: true,
    message: `Hora confirmada el ${input.date} de ${formatMinutes(input.start)} a ${formatMinutes(input.start + v.duration)}.`,
  };
}

export async function cancelAppointment(formData: FormData) {
  const user = await getUser();
  if (!user) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  // El paciente solo puede cancelar sus horas futuras; el administrador, cualquiera futura.
  await db().query(
    `UPDATE appointments SET status = 'cancelada'
     WHERE id = $1 AND status = 'confirmada' AND starts_at > now()
       AND (user_id = $2 OR $3::boolean)`,
    [id, user.id, user.isAdmin],
  );
  revalidatePath("/mis-horas");
  revalidatePath("/admin");
}
