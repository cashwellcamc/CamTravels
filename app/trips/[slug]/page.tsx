import { notFound } from "next/navigation";
import { trips, getTripBySlug } from "@/data/index";
import TripPageClient from "@/components/TripPageClient";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return trips.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const trip = getTripBySlug(slug);
  if (!trip) return {};
  return { title: `${trip.title} ${trip.year} — Cam's Travels` };
}

export default async function TripPage({ params }: Props) {
  const { slug } = await params;
  const trip = getTripBySlug(slug);
  if (!trip) notFound();
  return <TripPageClient initialTrip={trip} />;
}
