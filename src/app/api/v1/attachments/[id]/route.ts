import { NextResponse } from "next/server";
import { route } from "@/server/http/route";
import { openAttachment } from "@/server/services/attachmentService";

export const GET = route({ roles: ["chair", "section", "dept"] }, async ({ params, ctx }) => {
  const f = await openAttachment(Number(params.id) || 0, ctx);
  return new NextResponse(new Uint8Array(f.bytes), {
    headers: {
      "Content-Type": f.mime,
      // Always a download, and never run as a page
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
});
