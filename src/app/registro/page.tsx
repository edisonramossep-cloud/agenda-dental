import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getUser } from "@/lib/session";

export default async function RegistroPage() {
  if (await getUser()) redirect("/agendar");
  return (
    <div className="card mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-semibold">Crear cuenta</h1>
      <RegisterForm />
    </div>
  );
}
