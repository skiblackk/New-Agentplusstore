/**
 * GOOGLE MAPS FRONTEND INTEGRATION - ESSENTIAL GUIDE
 *
 * USAGE FROM PARENT COMPONENT:
 * ======
 *
 * const mapRef = useRef<google.maps.Map | null>(null);
 *
 * <MapView
 *   initialCenter={{ lat: 40.7128, lng: -74.0060 }}
 *   initialZoom={15}
 *   onMapReady={(map) => {
 *     mapRef.current = map; // Store to control map from parent anytime, google map itself is in charge of the re-rendering, not react state.
 * </MapView>
 *
 * ======
 * Available Libraries and Core Features:
 * -------------------------------
 * 📍 MARKER (from `marker` library)
 * - Attaches to map using { map, position }
 * new google.maps.marker.AdvancedMarkerElement({
 *   map,
 *   position: { lat: 37.7749, lng: -122.4194 },
 *   title: "San Francisco",
 * });
 *
 * -------------------------------
 * 🏢 PLACES (from `places` library)
 * - Does not attach directly to map; use data with your map manually.
 * const place = new google.maps.places.Place({ id: PLACE_ID });
 * await place.fetchFields({ fields: ["displayName", "location"] });
 * map.setCenter(place.location);
 * new google.maps.marker.AdvancedMarkerElement({ map, position: place.location });
 *
 * -------------------------------
 * 🧭 GEOCODER (from `geocoding` library)
 * - Standalone service; manually apply results to map.
 * const geocoder = new google.maps.Geocoder();
 * geocoder.geocode({ address: "New York" }, (results, status) => {
 *   if (status === "OK" && results[0]) {
 *     map.setCenter(results[0].geometry.location);
 *     new google.maps.marker.AdvancedMarkerElement({
 *       map,
 *       position: results[0].geometry.location,
 *     });
 *   }
 * });
 *
 * -------------------------------
 * 📐 GEOMETRY (from `geometry` library)
 * - Pure utility functions; not attached to map.
 * const dist = google.maps.geometry.spherical.computeDistanceBetween(p1, p2);
 *
 * -------------------------------
 * 🛣️ ROUTES (from `routes` library)
 * - Combines DirectionsService (standalone) + DirectionsRenderer (map-attached)
 * const directionsService = new google.maps.DirectionsService();
 * const directionsRenderer = new google.maps.DirectionsRenderer({ map });
 * directionsService.route(
 *   { origin, destination, travelMode: "DRIVING" },
 *   (res, status) => status === "OK" && directionsRenderer.setDirections(res)
 * );
 *
 * -------------------------------
 * 🌦️ MAP LAYERS (attach directly to map)
 * - new google.maps.TrafficLayer().setMap(map);
 * - new google.maps.TransitLayer().setMap(map);
 * - new google.maps.BicyclingLayer().setMap(map);
 *
 * -------------------------------
 * ✅ SUMMARY
 * - “map-attached” → AdvancedMarkerElement, DirectionsRenderer, Layers.
 * - “standalone” → Geocoder, DirectionsService, DistanceMatrixService, ElevationService.
 * - “data-only” → Place, Geometry utilities.
 */

/// <reference types="@types/google.maps" />

import { useEffect, useRef, useState } from "react";
import { usePersistFn } from "@/hooks/usePersistFn";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google?: typeof google;
  }
}

function loadMapScript() {
  const libraries = "marker,places,geocoding,geometry";
  const previewBase = (import.meta.env.VITE_FRONTEND_FORGE_API_URL || "https://forge.manus.ai").replace(/\/+$/, "");
  const previewKey = import.meta.env.VITE_FRONTEND_FORGE_API_KEY || "";
  const directUrl = `${previewBase}/v1/maps/proxy/maps/api/js?key=${encodeURIComponent(previewKey)}&v=weekly&libraries=${libraries}`;
  const proxyUrl = `/api/maps-script?v=weekly&libraries=${libraries}&origin=${encodeURIComponent(window.location.origin)}&revision=origin-aware-2`;
  const sources = import.meta.env.DEV ? (previewKey ? [directUrl] : []) : [...(previewKey ? [directUrl] : []), proxyUrl];

  const attempt = (index: number): Promise<void> => new Promise((resolve, reject) => {
    const url = sources[index];
    if (!url) {
      reject(new Error("Google Maps is not configured for this site."));
      return;
    }
    const script = document.createElement("script");
    const fail = () => {
      script.remove();
      if (index + 1 < sources.length) {
        attempt(index + 1).then(resolve, reject);
      } else {
        reject(new Error("Failed to load Google Maps from the configured Maps proxy."));
      }
    };
    script.src = url;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (window.google?.maps) {
        script.remove();
        resolve();
      } else {
        fail();
      }
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });

  return attempt(0);
}

interface MapViewProps {
  className?: string;
  initialCenter?: google.maps.LatLngLiteral;
  initialZoom?: number;
  onMapReady?: (map: google.maps.Map) => void;
  onMapError?: (error: Error) => void;
}

export function MapView({
  className,
  initialCenter = { lat: 37.7749, lng: -122.4194 },
  initialZoom = 12,
  onMapReady,
  onMapError,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [fallbackVisible, setFallbackVisible] = useState(false);

  const init = usePersistFn(async () => {
    try {
      if (!window.google?.maps) await loadMapScript();
    } catch (error) {
      const normalized = error instanceof Error ? error : new Error("Google Maps could not be loaded.");
      console.error("Google Maps initialization failed", normalized);
      setFallbackVisible(true);
      onMapError?.(normalized);
      return;
    }
    if (!mapContainer.current) {
      const error = new Error("The map container is unavailable.");
      console.error(error.message);
      onMapError?.(error);
      return;
    }
    map.current = new window.google.maps.Map(mapContainer.current, {
      zoom: initialZoom,
      center: initialCenter,
      mapTypeControl: true,
      fullscreenControl: true,
      zoomControl: true,
      streetViewControl: true,
      mapId: "DEMO_MAP_ID",
    });
    if (onMapReady) {
      onMapReady(map.current);
    }
  });

  useEffect(() => {
    init();
  }, [init]);

  const embedUrl = `https://www.google.com/maps?q=${initialCenter.lat},${initialCenter.lng}&z=${initialZoom}&output=embed`;

  return (
    <div className={cn("w-full h-[500px]", className)} data-map-provider="google" aria-label="Google Maps local market map">
      {fallbackVisible ? (
        <iframe
          title="Google Maps local market view"
          src={embedUrl}
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div ref={mapContainer} className="w-full h-full" />
      )}
    </div>
  );
}
