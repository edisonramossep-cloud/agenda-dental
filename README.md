# Agenda Dental

Plataforma web para agendar horas con el **ortodoncista** o el **implantólogo**, con creación de cuentas e inicio de sesión.

## Reglas de la agenda

| Profesional | Prestación | Duración |
|---|---|---|
| Ortodoncista | Control de ortodoncia | 15 min |
| Ortodoncista | Instalación de brackets | 45 min |
| Ortodoncista | Retiro de brackets | 45 min |
| Implantólogo | Control de implantología | 15 min |
| Implantólogo | Cirugía de implante | 2 horas |
| Implantólogo | Cirugía de retiro de tercer molar | 45 min por muela (1 a 4) |

- Atención de lunes a viernes de 10:30 a 19:00 (hora de Chile, `America/Santiago`).
- Las horas comienzan cada 15 minutos y **la atención completa debe terminar a más tardar a las 19:00**.
- Cada profesional tiene su propia agenda. Un paciente tampoco puede tener dos horas a la vez.
- Los choques se impiden también en la base de datos (restricción `EXCLUDE` de Postgres), incluso si dos personas reservan al mismo tiempo.
- Se puede reservar hasta 90 días hacia adelante y cancelar horas futuras desde "Mis horas".
- Los correos listados en `ADMIN_EMAILS` ven la "Agenda clínica" con todas las horas del día.

Las duraciones y el horario están en `src/lib/agenda.ts`.

## Tecnología

Next.js 16 (App Router, Server Actions) · Postgres (Neon) · sesiones con cookie firmada (JWT) y contraseñas con bcrypt · Tailwind CSS.

## Despliegue en Vercel

1. En Vercel: **Add New → Project** e importa este repositorio.
2. En el proyecto: **Storage → Create Database → Neon (Postgres)** y conéctala. Esto crea `DATABASE_URL`.
3. En **Settings → Environment Variables** agrega:
   - `AUTH_SECRET` (recomendado): texto aleatorio de 32+ caracteres (`openssl rand -base64 32`). Si no se define, la clave de sesión se deriva de `DATABASE_URL`.
   - `ADMIN_EMAILS` (opcional): correos de la clínica separados por coma.
4. **Redeploy**. El build crea las tablas automáticamente (`scripts/migrate.mjs`).

## Desarrollo local

```bash
cp .env.example .env.local   # completa DATABASE_URL y AUTH_SECRET
npm install
npm run db:migrate
npm run dev
```
