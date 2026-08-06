import type { Location, Presentation, Region } from '../types/data';

const DATABASE = 'map-presenter-content';
const STORE = 'campaign';
const KEY = 'local-content';

export type StoredCampaign = {
  regions: Region[];
  locations: Location[];
  presentations: Presentation[];
  assets: Record<string, Blob>;
};

export const emptyCampaign = (): StoredCampaign => ({ regions: [], locations: [], presentations: [], assets: {} });

export async function loadStoredCampaign(): Promise<StoredCampaign> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(request.result ?? emptyCampaign());
    request.onerror = () => reject(request.error);
  });
}

export async function saveStoredCampaign(campaign: StoredCampaign): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).put(campaign, KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function mergeById<T extends { id: string }>(base: T[], additions: T[]): T[] {
  const merged = new Map(base.map((item) => [item.id, item]));
  additions.forEach((item) => merged.set(item.id, item));
  return [...merged.values()];
}

export function resolveStoredAssets(campaign: StoredCampaign): Omit<StoredCampaign, 'assets'> {
  const resolvePath = (value: string) => {
    if (!value.startsWith('local://')) return value;
    const blob = campaign.assets[value.slice('local://'.length)];
    return blob ? URL.createObjectURL(blob) : value;
  };
  return {
    regions: campaign.regions.map((region) => ({ ...region, map: resolvePath(region.map) })),
    locations: campaign.locations,
    presentations: campaign.presentations.map((presentation) => ({ ...presentation, slides: presentation.slides.map(resolvePath) })),
  };
}
