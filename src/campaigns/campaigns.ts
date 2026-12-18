import { z } from 'zod';

/** URL-Präfix, unter dem der Kampagnen-Ordner ausgeliefert wird (siehe vite/campaignsPlugin.ts). */
export const CONTENT_PREFIX = '/campaign-files/';

export const campaignSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
});
export type CampaignSummary = z.infer<typeof campaignSummarySchema>;

export const campaignBase = (campaignId: string) => `${CONTENT_PREFIX}${encodeURIComponent(campaignId)}/`;

/**
 * Bildpfade in den JSON-Dateien beziehen sich auf den Ordner der Kampagne:
 * "assets/maps/karte.webp" und (wie früher) "/assets/maps/karte.webp" zeigen beide auf
 * <Kampagne>/assets/maps/karte.webp. Vollständige URLs (https:, data:, blob:, local:) bleiben unverändert.
 */
export function resolveContentPath(campaignId: string, value: string): string {
  if (isExternalPath(value) || value.startsWith(CONTENT_PREFIX)) return value;
  return `${campaignBase(campaignId)}${value.replace(/^\.?\/+/u, '')}`;
}

/** Vollständige URLs (https:, data:, blob:, local: …), die nicht im Kampagnenordner liegen. */
export const isExternalPath = (value: string) => /^[a-z][a-z0-9+.-]*:/iu.test(value);

export async function fetchCampaigns(): Promise<CampaignSummary[]> {
  const response = await fetch(`${CONTENT_PREFIX}index.json`);
  if (!response.ok) throw new Error(`${CONTENT_PREFIX}index.json (${response.status})`);
  return z.array(campaignSummarySchema).parse(await response.json());
}
