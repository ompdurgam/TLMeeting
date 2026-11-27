import Shell from "@/components/layout/Shell";
import { demoMode } from "@/config/env";
import { currentContext } from "@/server/http/context";
import { officeRepository } from "@/server/repositories/officeRepository";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const { role } = await currentContext();
  const offices = demoMode() ? (await officeRepository.list()).map(({ id, designation, jurisdiction }) => ({ id, designation, jurisdiction })) : [];
  return (
    <Shell role={role} offices={offices}>
      {children}
    </Shell>
  );
}
