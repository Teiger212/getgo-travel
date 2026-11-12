import { assertValidSignature } from "@sanity/webhook"
import { revalidateTag } from "next/cache"
import { type NextRequest, NextResponse } from "next/server"
import { tagsForType } from "@/sanity/lib/cache-tags"

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json({ message: "Server misconfigured" }, { status: 500 })
  }

  const rawBody = await request.text()
  const signature = request.headers.get("sanity-webhook-signature") ?? ""

  // Use Sanity's official helper — earlier hand-rolled HMAC compared hex to
  // base64url and produced a false negative on every well-formed delivery.
  try {
    await assertValidSignature(rawBody, signature, secret)
  } catch {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 })
  }

  const type = typeof body._type === "string" ? body._type : null

  const tags = type ? tagsForType(type) : []

  if (tags.length > 0) {
    // `expire: 0` expires the entry outright, so the next request after a publish
    // waits for fresh data. A cache life profile such as "default" would instead
    // mark it stale and serve the old page once more while refetching in the
    // background — editors refreshing after publish would see their old content.
    for (const tag of tags) {
      revalidateTag(tag, { expire: 0 })
    }
    return NextResponse.json({ revalidated: true, tags })
  }

  // 200, not 4xx: an unmapped type is expected (nothing renders it), and a
  // non-2xx makes Sanity retry the delivery.
  return NextResponse.json({ revalidated: false })
}
