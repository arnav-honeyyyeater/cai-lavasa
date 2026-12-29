import { NextRequest, NextResponse } from "next/server";
import { getPublicEventByIdOrSlug } from "@/lib/public-data";
import { buildIcsFilename, generateEventIcs } from "@/lib/ics";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const event = await getPublicEventByIdOrSlug(id);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (!event.eventDate) {
    return NextResponse.json(
      { error: "Calendar export is not available until the session date is announced." },
      { status: 400 }
    );
  }

  const origin = req.nextUrl?.origin || process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
  const eventUrl = origin ? `${origin.replace(/\/$/, "")}/events#${event.slug || event.id}` : null;

  const icsBody = generateEventIcs({
    id: event.id,
    slug: event.slug,
    title: event.title,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    venue: event.venue,
    summary: event.summary,
    url: eventUrl,
  });

  const filename = buildIcsFilename(event.slug || event.title);

  return new NextResponse(icsBody, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
