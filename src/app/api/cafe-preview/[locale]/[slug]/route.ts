import { getPublicCafePreview } from "@/apis/cafes/server-preview";

const headers = { "Cache-Control": "no-store" };

export async function GET(_request: Request, context: RouteContext<"/api/cafe-preview/[locale]/[slug]">) {
  const { locale, slug } = await context.params;
  if ((locale !== "vi" && locale !== "en") || !slug || slug.length > 251) {
    return Response.json(null, { status: 404, headers });
  }
  try {
    const cafe = await getPublicCafePreview(locale, slug);
    return Response.json(cafe, { status: cafe ? 200 : 404, headers });
  } catch {
    return Response.json(null, { status: 503, headers });
  }
}
