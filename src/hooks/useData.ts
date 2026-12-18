import { useEffect, useState } from 'react';
import { locationsSchema, presentationsSchema, regionsSchema, type Location, type Presentation, type Region } from '../types/data';
import { loadStoredCampaign, mergeById, resolveStoredAssets } from '../storage/campaignStore';
import { campaignBase, resolveContentPath } from '../campaigns/campaigns';

type DataState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; locations: Location[]; presentations: Presentation[]; regions: Region[] };

/** Lädt eine Datendatei der Kampagne. Fehlt sie, gilt sie als leer. */
async function loadList(campaignId: string, name: string): Promise<unknown> {
  const url = `${campaignBase(campaignId)}data/${name}.json`;
  const response = await fetch(url);
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`${url} (${response.status})`);
  try { return await response.json(); }
  catch { throw new Error(`${url} ist kein gültiges JSON.`); }
}

export function useData(campaignId: string): DataState {
  const [state, setState] = useState<DataState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    const resolve = (value: string) => resolveContentPath(campaignId, value);
    Promise.all([loadList(campaignId, 'locations'), loadList(campaignId, 'presentations'), loadList(campaignId, 'regions'), loadStoredCampaign(campaignId)])
      .then(([locations, presentations, regions, stored]) => {
        const local = resolveStoredAssets(stored);
        return {
          locations: mergeById(locationsSchema.parse(locations), local.locations),
          presentations: mergeById(presentationsSchema.parse(presentations).map((item) => ({ ...item, slides: item.slides.map(resolve) })), local.presentations),
          regions: mergeById(regionsSchema.parse(regions).map((item) => ({ ...item, map: resolve(item.map) })), local.regions),
        };
      })
      .then((data) => active && setState({ status: 'ready', ...data }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        if (active) setState({ status: 'error', message });
      });
    return () => { active = false; };
  }, [campaignId]);

  return state;
}
