import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

const COOKIE = "sesion";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 días

function key() {
  // Usa AUTH_SECRET si existe. Si no, deriva la clave de la cadena de conexión
  // (que ya es secreta), para que el despliegue funcione sin configuración extra.
  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_POSTGRES_URL;
  const secret = process.env.AUTH_SECRET || (dbUrl ? `agenda-dental-session:${dbUrl}` : "");
  if (secret.length < 32) {
    throw new Error("Define AUTH_SECRET (mínimo 32 caracteres) o DATABASE_URL.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ sub: String(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE);
}

export type User = { id: number; name: string; email: string; phone: string | null; isAdmin: boolean };

export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) return null;
    const { rows } = await db().query(
      "SELECT id, name, email, phone FROM users WHERE id = $1",
      [id],
    );
    if (!rows[0]) return null;
    const u = rows[0];
    return { id: Number(u.id), name: u.name, email: u.email, phone: u.phone, isAdmin: isAdminEmail(u.email) };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/ingresar");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/");
  return user;
}
