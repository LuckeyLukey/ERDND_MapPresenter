export type CampaignSummary = { id: string; name: string; description?: string };

export const projectRoot: string;
export const CONFIG_FILE: string;
export const CAMPAIGN_ID: RegExp;
export const CONTENT_PREFIX: string;
export const RESERVED_IDS: Set<string>;
export function resolveCampaignsDir(root?: string, env?: Record<string, string | undefined>): string;
export function listCampaigns(campaignsDir: string): Promise<CampaignSummary[]>;
export function resolveCampaignFile(campaignsDir: string, urlPath: string): string | undefined;
export function isDirectory(target: string): Promise<boolean>;
export function toSlug(value: string): string;
