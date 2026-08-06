import type { Location, Presentation } from '../types/data';

export function contentForRegion(regionId: string, locations: Location[], presentations: Presentation[]) {
  return {
    locations: locations.filter((location) => location.region === regionId),
    presentations: presentations.filter((presentation) => presentation.region === regionId),
  };
}
