import { useEffect, useState } from 'react';
import { locationsSchema, presentationsSchema, regionsSchema, type Location, type Presentation, type Region } from '../types/data';
import { loadStoredCampaign, mergeById, resolveStoredAssets } from '../storage/campaignStore';
import { useContentSource } from '../campaigns/sources';

type DataState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; locations: Location[]; presentations: Presentation[]; regions: Region[] };

export function useData(campaignId: string): DataState {
  const source = useContentSource();
  const [state, setState] = useState<DataState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    setState({ status: 'loading' });
    const resolve = async (value: string) => {
      const url = await source.resolveAsset(campaignId, value);
      if (url !== value) {
        if (active) created.push(url); else source.release([url]);
      }
      return url;
    };
    // Fehlende Datendateien gelten als leer.
    const loadList = async (name: string) => (await source.readJson(campaignId, `data/${name}.json`)) ?? [];
    Promise.all([loadList('locations'), loadList('presentations'), loadList('regions'), loadStoredCampaign(campaignId)])
      .then(async ([locations, presentations, regions, stored]) => {
        const local = resolveStoredAssets(stored);
        const resolvedPresentations = await Promise.all(presentationsSchema.parse(presentations).map(async (item) => ({ ...item, slides: await Promise.all(item.slides.map(resolve)) })));
        const resolvedRegions = await Promise.all(regionsSchema.parse(regions).map(async (item) => ({ ...item, map: await resolve(item.map) })));
        return {
          locations: mergeById(locationsSchema.parse(locations), local.locations),
          presentations: mergeById(resolvedPresentations, local.presentations),
          regions: mergeById(resolvedRegions, local.regions),
        };
      })
      .then((data) => active && setState({ status: 'ready', ...data }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        if (active) setState({ status: 'error', message });
      });
    return () => { active = false; source.release(created); };
  }, [campaignId, source]);

  return state;
}
