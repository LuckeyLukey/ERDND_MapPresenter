import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import type { CampaignSummary } from '../campaigns/campaigns';

export function CampaignHome({ campaigns }: { campaigns: CampaignSummary[] }) {
  useEffect(() => { document.title = 'Map Presenter'; }, []);
  if (campaigns.length === 1) return <Navigate to={`/${campaigns[0].id}`} replace />;
  if (campaigns.length === 0) {
    return <div className="status campaign-home"><h1>Noch keine Kampagne</h1><p>Lege im Kampagnen-Ordner einen Unterordner an, z. B. mit</p><code>npm run new:campaign -- "Meine Kampagne"</code><p>Danach diese Seite neu laden.</p></div>;
  }
  return <main className="campaign-home"><header><span className="eyebrow">Map Presenter</span><h1>Kampagne wählen</h1></header><ul className="campaign-list">{campaigns.map((campaign) => <li key={campaign.id}><Link to={`/${campaign.id}`}><strong>{campaign.name}</strong>{campaign.description && <span>{campaign.description}</span>}</Link></li>)}</ul></main>;
}
