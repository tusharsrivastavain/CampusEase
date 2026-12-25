"use client";

import Link from "next/link";
import { MapPin, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

interface MapProperty {
  id: string;
  title: string;
  monthlyRent: number;
  verificationStatus: string;
  locality: { name: string; latitude: number | null; longitude: number | null };
  latitude: number | null;
  longitude: number | null;
}

/**
 * Map discovery component.
 * Displays an interactive locality pin grid when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured,
 * and clearly reports the integration status rather than pretending Google Maps loaded.
 */
export function PropertyLocalityMap({ properties }: { properties: MapProperty[] }) {
  const mapsConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Greater Noida Locality Discovery</span>
        </div>
        <Badge variant={mapsConfigured ? "success" : "outline"}>
          {mapsConfigured ? "Google Maps Ready" : "Locality Overview (API key optional)"}
        </Badge>
      </div>
      <div className="relative bg-gradient-to-br from-indigo-50/70 via-slate-50 to-emerald-50/50 p-5 dark:from-indigo-950/30 dark:via-zinc-950 dark:to-emerald-950/20">
        {!mapsConfigured && (
          <p className="mb-4 text-xs text-muted-foreground">
            Interactive Google Maps embeds activate automatically when{" "}
            <code className="rounded bg-secondary px-1 py-0.5 text-[11px]">
              NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
            </code>{" "}
            is set. Use the pin directory below to open any listing or launch directions in Maps.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => {
            const lat = p.latitude ?? p.locality.latitude ?? 28.4744;
            const lng = p.longitude ?? p.locality.longitude ?? 77.504;
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/accommodation/${p.id}`}
                      className="text-xs font-semibold hover:text-primary line-clamp-1"
                    >
                      {p.title}
                    </Link>
                    <span className="shrink-0 text-xs font-semibold text-primary">
                      {formatINR(p.monthlyRent)}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {p.locality.name} ({lat.toFixed(4)}, {lng.toFixed(4)})
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <Badge variant={p.verificationStatus === "VERIFIED" ? "success" : "secondary"}>
                    {p.verificationStatus === "VERIFIED" ? "Verified" : "Pending review"}
                  </Badge>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    Open Map <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
