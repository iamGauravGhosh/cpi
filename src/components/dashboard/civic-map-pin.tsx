"use client";

import { AdvancedMarker, Marker, Pin } from "@vis.gl/react-google-maps";

import {
  civicMapUsesCloudStyle,
  CIVIC_PIN_TEAL,
} from "@/lib/civic/map-styles";

const PIN_PATH =
  "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5 2.5 2.5z";

const DOT_PATH = "M 0, 0 m -5, 0 a 5,5 0 1,0 10,0 a 5,5 0 1,0 -10,0";

function pinAnchor(): google.maps.Point {
  if (typeof google !== "undefined" && google.maps?.Point) {
    return new google.maps.Point(12, 22);
  }
  return { x: 12, y: 22 } as google.maps.Point;
}

function pinSymbol(color: string): google.maps.Symbol {
  return {
    path: PIN_PATH,
    fillColor: color,
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 1.4,
    scale: 1.55,
    anchor: pinAnchor(),
  };
}

function dotSymbol(color: string): google.maps.Symbol {
  return {
    path: DOT_PATH,
    fillColor: color,
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
    scale: 1.4,
  };
}

export function CivicMapPin({
  position,
  title,
  color = CIVIC_PIN_TEAL,
  onClick,
}: {
  position: google.maps.LatLngLiteral;
  title?: string;
  color?: string;
  onClick?: () => void;
}) {
  if (civicMapUsesCloudStyle()) {
    return (
      <AdvancedMarker position={position} title={title} onClick={onClick}>
        <Pin background={color} borderColor="#fff" glyphColor="#fff" />
      </AdvancedMarker>
    );
  }

  return (
    <Marker
      position={position}
      title={title}
      onClick={onClick}
      icon={pinSymbol(color)}
    />
  );
}

export function CivicOriginMarker({
  position,
}: {
  position: google.maps.LatLngLiteral;
}) {
  if (civicMapUsesCloudStyle()) {
    return (
      <AdvancedMarker position={position} title="Your location">
        <div className="relative flex size-5 items-center justify-center">
          <span className="absolute size-5 animate-ping rounded-full bg-primary/40" />
          <span className="relative size-3 rounded-full bg-primary ring-2 ring-background" />
        </div>
      </AdvancedMarker>
    );
  }

  return (
    <Marker
      position={position}
      title="Your location"
      clickable={false}
      icon={dotSymbol(CIVIC_PIN_TEAL)}
      zIndex={999}
    />
  );
}
