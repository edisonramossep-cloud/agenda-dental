import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { getUser } from "@/lib/session";

export default async function IngresarPage({ searchParams }: PageProps<"/ingresar">) {
  if (await getUser()) redirect("/agendar");
  const { next } = await searchParams;
  return (
    <div className="card mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-semibold">Ingresar</h1>
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </div>
  );
}
