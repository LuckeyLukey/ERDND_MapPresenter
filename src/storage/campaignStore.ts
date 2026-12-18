import type { Location, Presentation, Region } from '../types/data';

const DATABASE = 'map-presenter-content';
const STORE = 'campaign';
/** Schlüssel aus der Zeit vor der Kampagnenunterstützung (eine Kampagne pro Installation). */
const LEGACY_KEY = 'local-content';
const LEGACY_MARKERS_KEY = 'erdnd-map-presenter.locations';

export type StoredCampaign = {
  regions: Region[];
  locations: Location[];
  presentations: Presentation[];
  assets: Record<string, Blob>;
};

export const emptyCampaign = (): StoredCampaign => ({ regions: [], locations: [], presentations: [], assets: {} });

const storageKey = (campaignId: string) => `campaign:${campaignId}`;
export const markersStorageKey = (campaignId: string) => `map-presenter.${campaignId}.locations`;

export async function loadStoredCampaign(campaignId: string): Promise<StoredCampaign> {
  return (await readRecord(storageKey(campaignId))) ?? emptyCampaign();
}

export async function saveStoredCampaign(campaignId: string, campaign: StoredCampaign): Promise<void> {
  await writeRecord((store) => store.put(campaign, storageKey(campaignId)));
}

/** Browser-Inhalte, die noch keiner Kampagne zugeordnet sind (ältere Versionen). */
export async function loadLegacyCampaign(): Promise<StoredCampaign | undefined> {
  const legacy = await readRecord(LEGACY_KEY);
  if (legacy) return legacy;
  return localStorage.getItem(LEGACY_MARKERS_KEY) ? emptyCampaign() : undefined;
}

/** Übernimmt ältere Browser-Inhalte und Marker in die angegebene Kampagne und entfernt die Altdaten. */
export async function adoptLegacyCampaign(campaignId: string): Promise<void> {
  const legacy = await readRecord(LEGACY_KEY);
  if (legacy) {
    const current = await loadStoredCampaign(campaignId);
    const merged: StoredCampaign = {
      regions: mergeById(current.regions, legacy.regions),
      locations: mergeById(current.locations, legacy.locations),
      presentations: mergeById(current.presentations, legacy.presentations),
      assets: { ...current.assets, ...legacy.assets },
    };
    await writeRecord((store) => { store.put(merged, storageKey(campaignId)); store.delete(LEGACY_KEY); });
  }
  const legacyMarkers = localStorage.getItem(LEGACY_MARKERS_KEY);
  if (legacyMarkers) {
    if (!localStorage.getItem(markersStorageKey(campaignId))) localStorage.setItem(markersStorageKey(campaignId), legacyMarkers);
    localStorage.removeItem(LEGACY_MARKERS_KEY);
  }
}

async function readRecord(key: string): Promise<StoredCampaign | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result ?? undefined);
    request.onerror = () => reject(request.error);
  });
}

async function writeRecord(change: (store: IDBObjectStore) => void): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE, 'readwrite');
    change(transaction.objectStore(STORE));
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
