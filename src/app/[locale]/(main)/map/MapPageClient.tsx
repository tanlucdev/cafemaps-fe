"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import type mapboxgl from "mapbox-gl";
import { useTranslations } from "next-intl";
import type { Cafe } from "@/types/cafe";
import { getCurrentAccessToken, saveAuthReturnUrl } from "@/lib/auth-client";
import { coverObjectPosition } from "@/lib/cover-image";
import { isUnauthorizedError } from "@/apis/http";
import { markVisitedCafe, unmarkVisitedCafe } from "@/apis/visited";
import { Link, useRouter } from "@/i18n/navigation";
import { cafePoint, statusLabel, type CafeCollection, type Point } from "./helpers";
import { MapPanel } from "./MapPanel";
import { useVisitedMapData } from "./useVisitedMapData";
import { useTheme } from "@/components/providers/ThemeProvider";
import { resolveTheme } from "@/components/providers/theme";
import { registerCafeLayers } from "./map-layers";
import { mapStyle } from "./map-style";

type MapboxModule = typeof import("mapbox-gl").default;

export default function MapPageClient({
  locale,
  cafes,
  initialVisitedIds,
}: {
  locale: string;
  cafes: Cafe[];
  initialVisitedIds: string[];
}) {
  const t = useTranslations("map");
  const { theme } = useTheme();
  const router = useRouter();
  const redirectToLogin = useCallback(() => {
    saveAuthReturnUrl();
    router.push("/login");
  }, [router]);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapboxRef = useRef<MapboxModule | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const [popupContent, setPopupContent] = useState<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const {
    cafes: mapCafes,
    visitedIds,
    setVisitedIds,
  } = useVisitedMapData({
    initialCafes: cafes,
    initialVisitedIds,
    locale,
    onUnauthorized: redirectToLogin,
  });
  const visibleCafes = useMemo(
    () => mapCafes.filter((cafe) => cafePoint(cafe, visitedIds.has(cafe.id))),
    [mapCafes, visitedIds],
  );
  const selectedCafe = visibleCafes.find((cafe) => cafe.id === selectedId) ?? null;
  const data = useMemo<CafeCollection>(
    () => ({
      type: "FeatureCollection",
      features: visibleCafes.flatMap((cafe) => cafePoint(cafe, visitedIds.has(cafe.id)) ?? []),
    }),
    [visibleCafes, visitedIds],
  );
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const toggleVisited = useCallback(
    async (cafe: Cafe) => {
      const token = await getCurrentAccessToken();
      if (!token) {
        saveAuthReturnUrl();
        router.push("/login");
        return;
      }
      const nextVisited = !visitedIds.has(cafe.id);
      setBusyId(cafe.id);
      setVisitedIds(
        (current) =>
          new Set(
            nextVisited ? [...current, cafe.id] : [...current].filter((id) => id !== cafe.id),
          ),
      );
      try {
        if (nextVisited) await markVisitedCafe(cafe.id, token);
        else await unmarkVisitedCafe(cafe.id, token);
      } catch (error) {
        setVisitedIds(
          (current) =>
            new Set(
              nextVisited ? [...current].filter((id) => id !== cafe.id) : [...current, cafe.id],
            ),
        );
        if (isUnauthorizedError(error)) router.push("/login");
      } finally {
        setBusyId(null);
      }
    },
    [router, setVisitedIds, visitedIds],
  );

  useEffect(() => {
    if (!token || !boxRef.current || mapRef.current) return;
    let frame = 0;
    let map: mapboxgl.Map | null = null;
    let disposed = false;
    const syncSize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map?.resize());
    };

    (async () => {
      const mapbox = (await import("mapbox-gl")).default;
      if (disposed || !boxRef.current || mapRef.current) return;
      mapboxRef.current = mapbox;
      mapbox.accessToken = token;
      const nextMap = new mapbox.Map({
        container: boxRef.current,
        style: mapStyle(resolveTheme(document.documentElement.dataset.theme ?? null)),
        center: [106.7009, 10.7769],
        zoom: 11,
        cooperativeGestures: true,
      });
      map = nextMap;
      mapRef.current = map;
      nextMap.addControl(new mapbox.NavigationControl({ showCompass: false }), "top-right");
      nextMap.once("idle", syncSize);
      let interactionsRegistered = false;
      nextMap.on("style.load", () => {
        if (disposed || mapRef.current !== nextMap) return;
        registerCafeLayers(nextMap, dataRef.current);
        if (interactionsRegistered) return;
        interactionsRegistered = true;
        nextMap.on("click", "clusters", (event) => {
          const feature = nextMap.queryRenderedFeatures(event.point, { layers: ["clusters"] })[0];
          const source = nextMap.getSource("cafes") as mapboxgl.GeoJSONSource | undefined;
          if (!feature || !source) return;
          source.getClusterExpansionZoom(feature.properties?.cluster_id, (error, zoom) => {
            if (!error && zoom != null)
              nextMap.easeTo({ center: (feature.geometry as Point).coordinates, zoom });
          });
        });
        nextMap.on("click", "cafes", (event) => {
          const feature = event.features?.[0];
          const id = feature?.properties?.id;
          if (typeof id === "string") setSelectedId(id);
        });
        nextMap.on("click", (event) => {
          if (!nextMap.getLayer("clusters") || !nextMap.getLayer("cafes")) return;
          const features = nextMap.queryRenderedFeatures(event.point, {
            layers: ["clusters", "cafes"],
          });
          if (features.length === 0) setSelectedId(null);
        });
        for (const layer of ["clusters", "cafes"]) {
          nextMap.on("mouseenter", layer, () => (nextMap.getCanvas().style.cursor = "pointer"));
          nextMap.on("mouseleave", layer, () => (nextMap.getCanvas().style.cursor = ""));
        }
      });
      window.visualViewport?.addEventListener("resize", syncSize);
      window.visualViewport?.addEventListener("scroll", syncSize);
      window.addEventListener("orientationchange", syncSize);
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("resize", syncSize);
      window.visualViewport?.removeEventListener("scroll", syncSize);
      window.removeEventListener("orientationchange", syncSize);
      popupRef.current?.remove();
      map?.remove();
      mapRef.current = null;
      mapboxRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    mapRef.current?.setStyle(mapStyle(theme));
  }, [theme]);

  useEffect(() => {
    const source = mapRef.current?.getSource("cafes") as mapboxgl.GeoJSONSource | undefined;
    source?.setData(data);
  }, [data]);

  useEffect(() => {
    if (!selectedCafe || !mapRef.current || !mapboxRef.current) {
      popupRef.current?.remove();
      popupRef.current = null;
      setPopupContent(null);
      return;
    }
    const point = cafePoint(selectedCafe, visitedIds.has(selectedCafe.id));
    if (!point) return;
    const el = document.createElement("div");
    el.className = "w-[230px] overflow-hidden rounded-2xl bg-[var(--surface-raised)] text-[var(--foreground)] shadow-[var(--shadow-sm)]";
    popupRef.current?.remove();
    popupRef.current = new mapboxRef.current.Popup({
      offset: 18,
      closeButton: false,
      closeOnClick: false,
      className: "cafe-map-popup",
    })
      .setLngLat(point.geometry.coordinates as [number, number])
      .setDOMContent(el)
      .addTo(mapRef.current);
    setPopupContent(el);
    mapRef.current.easeTo({
      center: point.geometry.coordinates as [number, number],
      zoom: Math.max(mapRef.current.getZoom(), 13),
    });
  }, [selectedCafe, visitedIds]);

  if (!token) {
    return (
      <main className="grid min-h-[100svh] place-items-center px-4 pt-20 text-center text-[var(--foreground)]">
        {t("missingToken")}
      </main>
    );
  }

  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-[var(--background)] pt-[70px] md:pt-[76px]">
      <div className="grid h-[calc(100svh-70px)] md:h-[calc(100svh-76px)] md:grid-cols-[360px_1fr]">
        <aside className="z-10 hidden overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)]/96 p-4 shadow-[var(--shadow-sm)] md:block">
          <MapPanel
            cafes={visibleCafes}
            visitedIds={visitedIds}
            selectedId={selectedCafe?.id}
            busyId={busyId}
            t={t}
            onSelect={setSelectedId}
            onToggle={toggleVisited}
          />
        </aside>
        <div ref={boxRef} className="min-h-0 w-full" />
      </div>
      <section className="fixed right-3 bottom-[92px] left-3 z-20 max-h-[38svh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)]/96 p-3 shadow-[var(--shadow-warm)] backdrop-blur md:hidden">
        <MapPanel
          cafes={visibleCafes}
          visitedIds={visitedIds}
          selectedId={selectedCafe?.id}
          busyId={busyId}
          t={t}
          onSelect={setSelectedId}
          onToggle={toggleVisited}
          compact
        />
      </section>
      {selectedCafe && popupContent && createPortal(
        <>
          <Image
            src={selectedCafe.coverImage ?? selectedCafe.images[0] ?? "/image/logo.png"}
            alt=""
            width={230}
            height={96}
            className="h-24 w-full object-cover"
            style={{ objectPosition: coverObjectPosition(selectedCafe) }}
          />
          <div className="p-3">
            <p className="font-black">{selectedCafe.name}</p>
            <p className="mt-1 text-xs text-[var(--foreground-muted)]">{selectedCafe.district ?? ""} · {statusLabel(selectedCafe, t)}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void toggleVisited(selectedCafe)} className="min-h-9 flex-1 rounded-full bg-[var(--accent)] px-3 text-xs font-black text-[var(--accent-foreground)]">
                {visitedIds.has(selectedCafe.id) ? t("unmark") : t("mark")}
              </button>
              <Link href={`/cafe/${selectedCafe.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-[var(--border)] px-3 text-xs font-black">
                {t("detail")}
              </Link>
            </div>
          </div>
        </>,
        popupContent,
      )}
    </main>
  );
}
