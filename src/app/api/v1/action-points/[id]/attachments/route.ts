import { ValidationError } from "@/server/http/errors";
import { route } from "@/server/http/route";
import { addAttachment } from "@/server/services/attachmentService";

export const POST = route({ roles: ["chair", "section", "dept"] }, async ({ req, params, ctx }) => {
  const form = await req.formData().catch(() => null);
  if (!form) throw new ValidationError("Choose a file.");
  const file = form.get("file");
  return addAttachment(params.id, file instanceof File ? file : null, ctx);
});
