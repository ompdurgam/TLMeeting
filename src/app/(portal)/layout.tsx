import PortalProvider from "@/providers/PortalProvider";
import QueryProvider from "@/providers/QueryProvider";
import { currentContext } from "@/server/http/context";
import { loadPortal } from "@/server/services/portalService";

export const dynamic = "force-dynamic";

/** Every signed-in screen gets its office's records from the database here. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const data = await loadPortal(await currentContext());
  return (
    <QueryProvider>
      <PortalProvider key={`${data.office.id}-${data.role}`} initial={data}>
        {children}
      </PortalProvider>
    </QueryProvider>
  );
}
