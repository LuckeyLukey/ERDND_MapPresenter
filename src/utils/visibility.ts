import type { Location } from '../types/data';

/** Sichtbarkeit je Präsentation. Ein Ort mit mehreren Markern gilt als sichtbar, sobald einer davon sichtbar ist. */
export function markerVisibility(locations: Location[]): Map<string, boolean> {
  const visibility = new Map<string, boolean>();
  locations.forEach((location) => visibility.set(location.presentationId, location.visible || (visibility.get(location.presentationId) ?? false)));
  return visibility;
}

/** Versteckt oder zeigt alle Marker eines Ortes. */
export function setMarkerVisibility(locations: Location[], presentationId: string, visible: boolean): Location[] {
  return locations.map((location) => location.presentationId === presentationId ? { ...location, visible } : location);
}
