import { useEffect, useState } from 'react';
import { locationsSchema, presentationsSchema, regionsSchema, type Location, type Presentation, type Region } from '../types/data';

type DataState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; locations: Location[]; presentations: Presentation[]; regions: Region[] };

export function useData(): DataState {
  const [state, setState] = useState<DataState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    Promise.all([fetch('/data/locations.json'), fetch('/data/presentations.json'), fetch('/data/regions.json')])
      .then(async ([locationsResponse, presentationsResponse, regionsResponse]) => {
        if (!locationsResponse.ok) throw new Error(`/data/locations.json (${locationsResponse.status})`);
        if (!presentationsResponse.ok) throw new Error(`/data/presentations.json (${presentationsResponse.status})`);
        if (!regionsResponse.ok) throw new Error(`/data/regions.json (${regionsResponse.status})`);
        return Promise.all([locationsResponse.json(), presentationsResponse.json(), regionsResponse.json()]);
      })
      .then(([locations, presentations, regions]) => ({
        locations: locationsSchema.parse(locations),
        presentations: presentationsSchema.parse(presentations),
        regions: regionsSchema.parse(regions),
      }))
      .then((data) => active && setState({ status: 'ready', ...data }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        if (active) setState({ status: 'error', message });
      });
    return () => { active = false; };
  }, []);

  return state;
}
