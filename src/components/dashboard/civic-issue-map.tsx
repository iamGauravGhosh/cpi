"use client";

import {
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useMap,
} from "@vis.gl/react-google-maps";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { SupportButton } from "@/components/dashboard/support-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  DEFAULT_MAP_CENTER,
  ISSUE_CATEGORIES,
  type IssueCategory,
  type IssueStatus,
} from "@/lib/civic/constants";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

export type MapIssue = {
  id: string;
  title: string;
  category: IssueCategory;
  status: IssueStatus;
  latitude: number;
  longitude: number;
  address: string | null;
  area: string | null;
  affected: number;
  isReporter: boolean;
  supported: boolean;
};

function FitIssues({ issues }: { issues: MapIssue[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || issues.length === 0 || !window.google?.maps) {
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const issue of issues) {
      bounds.extend({ lat: issue.latitude, lng: issue.longitude });
    }
    map.fitBounds(bounds, 64);
  }, [map, issues]);

  return null;
}

export function CivicIssueMap({
  issues,
  className,
}: {
  issues: MapIssue[];
  className?: string;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [category, setCategory] = useState<IssueCategory | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(
    () =>
      category === "all"
        ? issues
        : issues.filter((issue) => issue.category === category),
    [issues, category],
  );
  const selected = visible.find((issue) => issue.id === selectedId) ?? null;

  if (!apiKey) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        <p className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to load the live civic map. Issue
          pins are listed below until then.
        </p>
        <IssueList issues={visible} />
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap gap-1.5">
        <FilterChip
          active={category === "all"}
          onClick={() => setCategory("all")}
          label="All"
        />
        {ISSUE_CATEGORIES.map((item) => (
          <FilterChip
            key={item}
            active={category === item}
            onClick={() => setCategory(item)}
            label={CATEGORY_LABELS[item]}
            color={CATEGORY_COLORS[item]}
          />
        ))}
      </div>
      <div className="h-[min(70vh,560px)] overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Map
          defaultCenter={DEFAULT_MAP_CENTER}
          defaultZoom={12}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
        >
          <FitIssues issues={visible} />
          {visible.map((issue) => (
            <AdvancedMarker
              key={issue.id}
              position={{ lat: issue.latitude, lng: issue.longitude }}
              onClick={() => setSelectedId(issue.id)}
              title={issue.title}
            >
              <Pin
                background={CATEGORY_COLORS[issue.category]}
                borderColor="#fff"
                glyphColor="#fff"
              />
            </AdvancedMarker>
          ))}
          {selected ? (
            <InfoWindow
              position={{ lat: selected.latitude, lng: selected.longitude }}
              onCloseClick={() => setSelectedId(null)}
              maxWidth={280}
            >
              <div className="grid gap-2 p-1 text-sm text-zinc-900">
                <p className="font-medium">{selected.title}</p>
                <p className="text-xs text-zinc-600">
                  {CATEGORY_LABELS[selected.category]}
                  {selected.area ? ` · ${selected.area}` : ""}
                </p>
                <p className="text-xs">{selected.affected} residents affected</p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/complaints/${selected.id}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    View
                  </Link>
                  {!selected.isReporter ? (
                    <SupportButton
                      issueId={selected.id}
                      alreadySupported={selected.supported}
                    />
                  ) : null}
                </div>
              </div>
            </InfoWindow>
          ) : null}
        </Map>
      </div>
      <IssueList issues={visible} />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  color,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        active ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground",
      )}
    >
      {color ? (
        <span className="size-2 rounded-full" style={{ background: color }} />
      ) : null}
      {label}
    </button>
  );
}

function IssueList({ issues }: { issues: MapIssue[] }) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No public issues in this filter yet. Report one to place the first pin.
      </p>
    );
  }

  return (
    <ul className="grid gap-2">
      {issues.map((issue) => (
        <li
          key={issue.id}
          className="flex flex-col gap-2 rounded-xl border bg-card px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-medium">{issue.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {CATEGORY_LABELS[issue.category]}
              {issue.area ? ` · ${issue.area}` : ""}
              {` · ${issue.affected} affected`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} />
            <Badge variant="secondary">{issue.affected} affected</Badge>
            <Link
              href={`/dashboard/complaints/${issue.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Open
            </Link>
            {!issue.isReporter ? (
              <SupportButton
                issueId={issue.id}
                alreadySupported={issue.supported}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
