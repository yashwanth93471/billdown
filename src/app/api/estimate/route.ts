import { z } from "zod";
import { estimate } from "@/lib/engine/estimate";
import { workloadSchema } from "@/lib/workload/schema";

const MAX_BODY_BYTES = 64 * 1024;

export async function POST(request: Request): Promise<Response> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return Response.json({ error: "Workload is too large." }, { status: 413 });
  }
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) {
    return Response.json({ error: "Workload is too large." }, { status: 413 });
  }
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = workloadSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Workload is invalid.", issues: z.flattenError(parsed.error) }, { status: 400 });
  }
  const today = new Date().toISOString().slice(0, 10);
  return Response.json(estimate(parsed.data, today));
}
