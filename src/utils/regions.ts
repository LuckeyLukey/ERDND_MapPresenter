import type { Location, Presentation } from '../types/data';

export function contentForRegion(regionId: string, locations: Location[], presentations: Presentation[]) {
  // Marker ohne Präsentation führen ins Leere und ließen sich über die Ortsliste nicht verstecken.
  const known = new Set(presentations.map((presentation) => presentation.id));
  return {
    locations: locations.filter((location) => location.region === regionId && known.has(location.presentationId)),
    presentations: presentations.filter((presentation) => presentation.region === regionId),
  };
}
