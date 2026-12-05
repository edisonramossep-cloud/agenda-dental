import { BookingForm } from "@/components/BookingForm";
import { requireUser } from "@/lib/session";

export default async function AgendarPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-semibold">Agendar hora</h1>
      <p className="mb-6 text-slate-500">Hola {user.name.split(" ")[0]}, elige tu atención.</p>
      <BookingForm />
    </div>
  );
}
