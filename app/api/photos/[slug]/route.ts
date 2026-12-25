import { NextResponse } from "next/server";
import { getTripPhotos } from "@/sanity/queries";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const photos = await getTripPhotos(slug);
  return NextResponse.json(photos);
}
