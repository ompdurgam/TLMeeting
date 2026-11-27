import { route } from "@/server/http/route";
import { ValidationError } from "@/server/http/errors";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import { savedView } from "@/server/validation/schemas";

export const PUT = route({ body: savedView }, async ({ params, body, ctx }) => {
  const name = decodeURIComponent(params.name).trim();
  if (!name || name.length > 40) throw new ValidationError("Give the view a name of up to 40 letters.");
  await settingsRepository.saveView(ctx.office.id, ctx.role, name, body);
});
