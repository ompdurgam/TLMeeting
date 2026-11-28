import { NextResponse } from "next/server";
import { route } from "@/server/http/route";
import { openAttachment } from "@/server/services/attachmentService";

export const GET = route({ roles: ["chair", "section", "dept"] }, async ({ req, params, ctx }) => {
  const f = await openAttachment(Number(params.id) || 0, ctx);
  const inline = req.nextUrl.searchParams.get("inline") === "1";
  return new NextResponse(new Uint8Array(f.bytes), {
    headers: {
      "Content-Type": f.mime,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "Content-Security-Policy": inline ? "frame-ancestors 'self'" : "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
});
