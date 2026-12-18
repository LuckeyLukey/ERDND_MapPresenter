import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import type { CampaignSummary } from '../campaigns/campaigns';
import { useContentSource } from '../campaigns/sources';

export function CampaignHome({ campaigns, onChangeFolder }: { campaigns: CampaignSummary[]; onChangeFolder?: () => void }) {
  const source = useContentSource();
  useEffect(() => { document.title = 'Map Presenter'; }, []);
  if (campaigns.length === 1) return <Navigate to={`/${campaigns[0].id}`} replace />;
  const changeFolder = onChangeFolder && <button className="manage-button" onClick={onChangeFolder}>Anderen Ordner wählen</button>;
  if (campaigns.length === 0) {
    if (source.kind === 'folder') {
      return <div className="status campaign-home"><h1>Keine Kampagne gefunden</h1><p>Im Ordner „{source.folderName}“ liegt keine Kampagne. Wähle den Kampagnen-Ordner (ein Unterordner pro Kampagne) oder den Ordner einer einzelnen Kampagne mit <code>data/</code> und <code>assets/</code>.</p>{changeFolder}</div>;
    }
    return <div className="status campaign-home"><h1>Noch keine Kampagne</h1><p>Lege im Kampagnen-Ordner einen Unterordner an, z. B. mit</p><code>npm run new:campaign -- "Meine Kampagne"</code><p>Danach diese Seite neu laden.</p></div>;
  }
  return <main className="campaign-home"><header><span className="eyebrow">Map Presenter{source.folderName ? ` · ${source.folderName}` : ''}</span><h1>Kampagne wählen</h1></header><ul className="campaign-list">{campaigns.map((campaign) => <li key={campaign.id}><Link to={`/${campaign.id}`}><strong>{campaign.name}</strong>{campaign.description && <span>{campaign.description}</span>}</Link></li>)}</ul>{changeFolder}</main>;
}
