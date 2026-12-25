import type { Location, Presentation } from '../types/data';

/**
 * Entfernt doppelte Marker an exakt derselben Stelle. Sie entstehen, wenn im Browser noch Marker mit
 * früheren IDs gespeichert sind, während der Kampagnenordner dieselben Orte unter neuen IDs enthält.
 * Entfernt wird nur ein Marker, dessen Präsentation in seiner Region fehlt (er steht nicht in der Ortsliste)
 * oder der auf dieselbe Präsentation zeigt wie sein Gegenstück.
 */
export function dropDuplicateMarkers(locations: Location[], presentations: Presentation[]): Location[] {
  const listed = new Set(presentations.map((item) => key(item.region, item.id)));
  const isListed = (location: Location) => listed.has(key(location.region, location.presentationId));
  const kept = new Map<string, Location[]>();
  locations.filter(isListed).forEach((location) => {
    const place = key(location.region, location.x, location.y);
    // Bei gleicher Präsentation gewinnt der spätere Eintrag.
    const others = (kept.get(place) ?? []).filter((item) => item.presentationId !== location.presentationId);
    kept.set(place, [...others, location]);
  });
  return locations.filter((location) => {
    const atPlace = kept.get(key(location.region, location.x, location.y));
    return !atPlace || atPlace.includes(location);
  });
}

const key = (...parts: (string | number)[]) => JSON.stringify(parts);
