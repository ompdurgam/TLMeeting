import { redirect } from "next/navigation";

/** Every meeting opens in the one meeting workspace; old archive links keep working. */
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const q = new URLSearchParams(await searchParams).toString();
  redirect(`/meetings/${id}${q ? `?${q}` : ""}`);
}
