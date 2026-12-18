import { useEffect, useState } from 'react';
import { fetchCampaigns, type CampaignSummary } from '../campaigns/campaigns';

type CampaignsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; campaigns: CampaignSummary[] };

export function useCampaigns(): CampaignsState {
  const [state, setState] = useState<CampaignsState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    fetchCampaigns()
      .then((campaigns) => active && setState({ status: 'ready', campaigns }))
      .catch((error: unknown) => active && setState({ status: 'error', message: error instanceof Error ? error.message : String(error) }));
    return () => { active = false; };
  }, []);
  return state;
}
