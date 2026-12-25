"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LatLngBoundsExpression, Map as LeafletMap, Marker } from "leaflet";
import { clinicsData } from "@/data/clinics";
import { districtPlaces, type DistrictPlace, type DistrictPlaceCategory } from "@/data/district-places";

type DistrictHealthMapProps = {
  text: {
    heading: string;
    description: string;
    searchLabel: string;
    searchPlaceholder: string;
    all: string;
    hospitals: string;
    clinics: string;
    hospital: string;
    clinic: string;
    results: string;
    noResults: string;
    selectPlace: string;
    directions: string;
    source: string;
    attribution: string;
    assignedNotice: string;
    assignedOne: string;
    category: string;
  };
};

const districtBounds: LatLngBoundsExpression = [
  [10.405, 79.08],
  [10.985, 79.43],
];

function placeDirectionsUrl(place: DistrictPlace) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.name}, ${place.address}`)}`;
}

function iconMarkup(category: DistrictPlaceCategory) {
  const glyph = category === "hospital" ? "+" : "•";
  return `<span class="district-map-pin district-map-pin-${category}" aria-hidden="true"><span>${glyph}</span></span>`;
}

export default function DistrictHealthMap({ text }: DistrictHealthMapProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DistrictPlaceCategory | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return districtPlaces.filter((place) => {
      const matchesCategory = category === "all" || place.category === category;
      const matchesSearch = !normalizedQuery || place.name.toLocaleLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });
  }, [category, query]);

  const selectedPlace = filteredPlaces.find((place) => place.id === selectedId) ?? null;

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;

    let cancelled = false;
    let resizeFrame = 0;
    let map: LeafletMap | null = null;
    const markers = markersRef.current;

    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !mapElementRef.current) return;

      map = L.map(mapElementRef.current, {
        center: [10.7867, 79.1378],
        zoom: 10,
        minZoom: 8,
        maxZoom: 18,
        scrollWheelZoom: false,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
      }).addTo(map);

      districtPlaces.forEach((place) => {
        const marker = L.marker([place.latitude, place.longitude], {
          icon: L.divIcon({
            className: "district-map-marker",
            html: iconMarkup(place.category),
            iconSize: [32, 40],
            iconAnchor: [16, 36],
            popupAnchor: [0, -34],
          }),
          title: place.name,
          alt: place.name,
          keyboard: true,
        });

        marker.bindPopup(
          `<strong>${place.name}</strong><br>${place.category === "hospital" ? text.hospital : text.clinic}<br>${place.address}<br><a href="${placeDirectionsUrl(place)}" target="_blank" rel="noopener noreferrer">${text.directions}</a>`,
        );
        marker.on("click", () => setSelectedId(place.id));
        markers.set(place.id, marker);
      });

      map.fitBounds(districtBounds);
      mapRef.current = map;
      setMapReady(true);
      resizeFrame = window.requestAnimationFrame(() => map?.invalidateSize());
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(resizeFrame);
      markers.clear();
      map?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [text.clinic, text.directions, text.hospital]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const visibleIds = new Set(filteredPlaces.map((place) => place.id));

    for (const [id, marker] of markersRef.current) {
      if (visibleIds.has(id)) marker.addTo(mapRef.current);
      else marker.remove();
    }
  }, [filteredPlaces, mapReady]);

  useEffect(() => {
    if (!selectedPlace) return;
    const marker = markersRef.current.get(selectedPlace.id);
    if (!marker || !mapRef.current) return;

    mapRef.current.panTo(marker.getLatLng(), { animate: true });
    marker.openPopup();
  }, [selectedPlace]);

  const setFilter = (value: DistrictPlaceCategory | "all") => {
    setCategory(value);
    const first = districtPlaces.find((place) =>
      (value === "all" || place.category === value)
      && (!query.trim() || place.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
    );
    setSelectedId(first?.id ?? null);
  };

  const selectPlace = (place: DistrictPlace) => {
    setSelectedId(place.id);
  };

  return (
    <section className="district-map-section" aria-labelledby="district-map-heading">
      <div className="district-map-inner">
        <header className="district-map-heading">
          <p className="eyebrow"><span className="eyebrow-line" />{text.category}</p>
          <h2 id="district-map-heading">{text.heading}</h2>
          <p className="district-map-description">{text.description}</p>
        </header>

        <div className="district-map-tools">
          <label className="district-map-search-label" htmlFor="district-place-search">{text.searchLabel}</label>
          <input
            className="district-map-search"
            id="district-place-search"
            type="search"
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              const nextPlaces = districtPlaces.filter((place) =>
                (category === "all" || place.category === category)
                && place.name.toLocaleLowerCase().includes(nextQuery.trim().toLocaleLowerCase()),
              );
              setSelectedId((current) => nextPlaces.some((place) => place.id === current)
                ? current
                : nextPlaces[0]?.id ?? null);
            }}
            placeholder={text.searchPlaceholder}
            autoComplete="off"
          />
          <div className="district-map-filters" role="group" aria-label={text.category}>
            {(["all", "hospital", "clinic"] as const).map((filter) => {
              const label = filter === "all" ? text.all : filter === "hospital" ? text.hospitals : text.clinics;
              return (
                <button
                  className={`district-map-filter${category === filter ? " is-active" : ""}`}
                  key={filter}
                  type="button"
                  aria-pressed={category === filter}
                  onClick={() => setFilter(filter)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="district-map-assigned-note">
          {text.assignedOne.replace("{count}", String(districtPlaces.filter((place) => place.assignedClinicId).length))} {text.assignedNotice.replace("{count}", String(clinicsData.length - districtPlaces.filter((place) => place.assignedClinicId).length))}
        </p>

        <div className="district-map-layout">
          <div className="district-map-canvas" ref={mapElementRef} role="application" aria-label={text.heading} />
          <aside className="district-map-sidebar" aria-label={text.results}>
            <p className="district-map-results-count">{filteredPlaces.length} {text.results}</p>
            {selectedPlace ? (
              <article className="district-map-place-detail" aria-live="polite">
                <span className={`district-map-category-badge district-map-category-${selectedPlace.category}`}>
                  {selectedPlace.category === "hospital" ? text.hospital : text.clinic}
                </span>
                <h3>{selectedPlace.name}</h3>
                <p>{selectedPlace.address}</p>
                <a className="district-map-directions" href={placeDirectionsUrl(selectedPlace)} target="_blank" rel="noopener noreferrer">
                  {text.directions}<span aria-hidden="true">↗</span>
                </a>
                <a className="district-map-source" href={selectedPlace.mapSourceUrl} target="_blank" rel="noopener noreferrer">
                  {text.source}
                </a>
              </article>
            ) : (
              <p className="district-map-empty-selection">{filteredPlaces.length ? text.selectPlace : text.noResults}</p>
            )}
            <ul className="district-map-results-list">
              {filteredPlaces.map((place) => (
                <li key={place.id}>
                  <button
                    className={`district-map-result${selectedId === place.id ? " is-selected" : ""}`}
                    type="button"
                    onClick={() => selectPlace(place)}
                  >
                    <span className={`district-map-result-dot district-map-result-dot-${place.category}`} aria-hidden="true" />
                    <span>{place.name}</span>
                    {place.assignedClinicId && <span className="district-map-assigned-tag">CareNear</span>}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <p className="district-map-attribution">{text.attribution}</p>
      </div>
    </section>
  );
}
