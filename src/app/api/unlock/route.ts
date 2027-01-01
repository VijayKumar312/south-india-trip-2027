import { tryPasscode } from "@/lib/unlock";

export async function POST(request: Request) {
  const result = await tryPasscode(request, "trip");
  return result instanceof Response ? result : Response.json(result);
}
