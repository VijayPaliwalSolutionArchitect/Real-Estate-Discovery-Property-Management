"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatListingPrice, type ListingSummary } from "@/lib/domain";
import type { GeoDrawMode, GeoPoint } from "@/lib/geo-filter";

interface InteractiveGeospatialMapProps {
  listings: ListingSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  drawMode?: GeoDrawMode;
  radiusCenter?: GeoPoint | null;
  radiusKm?: number;
  polygonPoints?: GeoPoint[];
  onMapClick?: (point: GeoPoint) => void;
}

/**
 * Real interactive Leaflet geospatial map (SRID 4326) with CartoDB Dark/Light tiles,
 * clickable price-pill markers, zoom/pan, and interactive Radius/Polygon boundary overlays.
 */
export default function InteractiveGeospatialMap({
  listings,
  activeId,
  onSelect,
  drawMode = "NONE",
  radiusCenter = null,
  radiusKm = 25,
  polygonPoints = [],
  onMapClick,
}: InteractiveGeospatialMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 3,
      zoomControl: true,
      attributionControl: false,
    });

    const isDark = !document.documentElement.classList.contains("light");
    const tileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    const tileLayer = L.tileLayer(tileUrl, {
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    const overlayLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      onMapClickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;
    overlayLayerRef.current = overlayLayer;
    markersLayerRef.current = markersLayer;

    const observer = new MutationObserver(() => {
      const nowDark = !document.documentElement.classList.contains("light");
      tileLayer.setUrl(
        nowDark
          ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      );
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update markers and fit bounds when listings or activeId change (skip auto-fit while actively drawing)
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (listings.length === 0) return;

    const bounds = L.latLngBounds([]);

    listings.forEach((item) => {
      if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) return;
      const isActive = item.id === activeId;
      const priceText = formatListingPrice(item.priceAmount, item.currencyCode, item.priceBasis);

      const icon = L.divIcon({
        className: "propsphere-map-pin",
        html: `<div style="
          transform: translate(-50%, -50%) scale(${isActive ? 1.12 : 1});
          padding: 3px 9px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.15s ease;
          border: 1px solid ${isActive ? "rgba(255,255,255,0.85)" : "rgba(56,189,248,0.45)"};
          background: ${isActive ? "#0284c7" : "rgba(15, 23, 42, 0.9)"};
          color: #ffffff;
          box-shadow: ${isActive ? "0 0 18px rgba(14,165,233,0.75)" : "0 4px 12px rgba(0,0,0,0.45)"};
        ">${priceText}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([item.latitude, item.longitude], {
        icon,
        zIndexOffset: isActive ? 500 : 100,
      });

      marker.on("click", () => onSelect(item.id));
      marker.addTo(layer);
      bounds.extend([item.latitude, item.longitude]);
    });

    if (drawMode === "NONE" && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 12 });
    }
  }, [listings, activeId, onSelect, drawMode]);

  // Render Radius circle or Polygon boundary overlay
  useEffect(() => {
    const layer = overlayLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (drawMode === "RADIUS" && radiusCenter) {
      L.circle([radiusCenter.lat, radiusCenter.lng], {
        radius: radiusKm * 1000,
        color: "#38bdf8",
        weight: 2,
        fillColor: "#0284c7",
        fillOpacity: 0.18,
      }).addTo(layer);
      L.circleMarker([radiusCenter.lat, radiusCenter.lng], {
        radius: 5,
        color: "#ffffff",
        weight: 2,
        fillColor: "#38bdf8",
        fillOpacity: 1,
      }).addTo(layer);
    } else if (drawMode === "POLYGON" && polygonPoints.length > 0) {
      polygonPoints.forEach((pt) => {
        L.circleMarker([pt.lat, pt.lng], {
          radius: 4,
          color: "#ffffff",
          weight: 2,
          fillColor: "#f59e0b",
          fillOpacity: 1,
        }).addTo(layer);
      });
      if (polygonPoints.length >= 2) {
        const latLngs = polygonPoints.map((p) => [p.lat, p.lng] as [number, number]);
        if (polygonPoints.length >= 3) {
          L.polygon(latLngs, {
            color: "#f59e0b",
            weight: 2,
            fillColor: "#f59e0b",
            fillOpacity: 0.18,
          }).addTo(layer);
        } else {
          L.polyline(latLngs, { color: "#f59e0b", weight: 2, dashArray: "5,5" }).addTo(layer);
        }
      }
    }
  }, [drawMode, radiusCenter, radiusKm, polygonPoints]);

  return (
    <div
      ref={containerRef}
      className={`h-72 w-full overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] ${
        drawMode !== "NONE" ? "cursor-crosshair" : ""
      }`}
      aria-label="Interactive Geospatial Map"
    />
  );
}
