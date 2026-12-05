"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const fields = { name, email, phone };

  if (name.length < 2) return { error: "Ingresa tu nombre completo.", fields };
  if (!EMAIL_RE.test(email)) return { error: "Ingresa un correo válido.", fields };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres.", fields };
  if (password !== confirm) return { error: "Las contraseñas no coinciden.", fields };

  const hash = await bcrypt.hash(password, 10);
  let userId: number;
  try {
    const { rows } = await db().query(
      "INSERT INTO users (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id",
      [name, email, phone || null, hash],
    );
    userId = Number(rows[0].id);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return { error: "Ya existe una cuenta con ese correo.", fields };
    }
    throw err;
  }
  await createSession(userId);
  redirect("/agendar");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const { rows } = await db().query("SELECT id, password_hash FROM users WHERE email = $1", [email]);
  const ok = rows[0] && (await bcrypt.compare(password, rows[0].password_hash));
  if (!ok) return { error: "Correo o contraseña incorrectos.", fields: { email } };
  await createSession(Number(rows[0].id));
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/agendar");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
