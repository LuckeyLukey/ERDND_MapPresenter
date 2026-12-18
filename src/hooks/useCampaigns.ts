import { useEffect, useState } from 'react';
import type { CampaignSummary } from '../campaigns/campaigns';
import { useContentSource } from '../campaigns/sources';

type CampaignsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaigns: CampaignSummary[] };

export function useCampaigns(): CampaignsState {
  const source = useContentSource();
  const [state, setState] = useState<CampaignsState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    source.listCampaigns()
      .then((campaigns) => active && setState({ status: 'ready', campaigns }))
      .catch((error: unknown) => active && setState({ status: 'error', message: error instanceof Error ? error.message : String(error) }));
    return () => { active = false; };
  }, [source]);
  return state;
}
