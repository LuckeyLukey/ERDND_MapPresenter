import { useEffect, useMemo, useState, type FormEvent } from 'react';
import JSZip from 'jszip';
import { adoptLegacyCampaign, emptyCampaign, loadLegacyCampaign, loadStoredCampaign, markersStorageKey, saveStoredCampaign, type StoredCampaign } from '../storage/campaignStore';
import type { CampaignSummary } from '../campaigns/campaigns';
import { locationSchema, locationsSchema, presentationsSchema, regionSchema, type Presentation, type Region } from '../types/data';
import { toSlug } from '../utils/slug';

type Props = { campaign: CampaignSummary; baseRegions: Region[]; basePresentations: Presentation[]; onClose: () => void };

export function ContentManager({ campaign: campaignInfo, baseRegions, basePresentations, onClose }: Props) {
  const campaignId = campaignInfo.id;
  const markersKey = markersStorageKey(campaignId);
  const [legacy, setLegacy] = useState<StoredCampaign>();
  const [campaign, setCampaign] = useState<StoredCampaign>(emptyCampaign);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);
  const allRegions = useMemo(() => [...baseRegions, ...campaign.regions.filter((item) => !baseRegions.some((base) => base.id === item.id))], [baseRegions, campaign.regions]);
  const allPresentations = useMemo(() => [...basePresentations, ...campaign.presentations.filter((item) => !basePresentations.some((base) => base.id === item.id))], [basePresentations, campaign.presentations]);

  useEffect(() => { Promise.all([loadStoredCampaign(campaignId).then(setCampaign), loadLegacyCampaign().then(setLegacy)]).finally(() => setBusy(false)); }, [campaignId]);
  const persist = async (next: StoredCampaign, success: string) => { setBusy(true); await saveStoredCampaign(campaignId, next); setCampaign(next); setMessage(success); setBusy(false); };

  const addRegion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const name = String(data.get('name')); const id = toSlug(name); const file = data.get('map');
    if (!id || !(file instanceof File) || file.size === 0) return setMessage('Bitte Name und Kartenbild auswählen.');
    const assetId = `maps/${id}/${file.name}`; const region: Region = { id, name, map: `local://${assetId}` };
    await persist({ ...campaign, regions: [...campaign.regions.filter((item) => item.id !== id), region], assets: { ...campaign.assets, [assetId]: file } }, `Karte „${name}“ wurde hinzugefügt.`);
    form.reset();
  };

  const addPresentation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const title = String(data.get('title')); const region = String(data.get('region')); const id = toSlug(title); const files = data.getAll('slides').filter((item): item is File => item instanceof File && item.size > 0);
    if (!id || !region || files.length === 0) return setMessage('Bitte Region, POI-Name und mindestens ein Bild angeben.');
    const assets = { ...campaign.assets }; const slides = files.map((file, index) => { const assetId = `presentations/${id}/${String(index + 1).padStart(3, '0')}-${file.name}`; assets[assetId] = file; return `local://${assetId}`; });
    const presentation: Presentation = { id, title, region, slides };
    await persist({ ...campaign, presentations: [...campaign.presentations.filter((item) => item.id !== id), presentation], assets }, `POI „${title}“ mit ${files.length} Bildern wurde hinzugefügt.`);
    form.reset();
  };

  const appendSlides = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const id = String(data.get('presentation')); const current = allPresentations.find((item) => item.id === id); const files = data.getAll('slides').filter((item): item is File => item instanceof File && item.size > 0);
    if (!current || files.length === 0) return setMessage('Bitte POI und mindestens ein Bild auswählen.');
    const storedCurrent = campaign.presentations.find((item) => item.id === id) ?? current;
    const assets = { ...campaign.assets }; const added = files.map((file, index) => { const assetId = `presentations/${id}/${String(storedCurrent.slides.length + index + 1).padStart(3, '0')}-${file.name}`; assets[assetId] = file; return `local://${assetId}`; });
    const presentation = { ...storedCurrent, slides: [...storedCurrent.slides, ...added] };
    await persist({ ...campaign, presentations: [...campaign.presentations.filter((item) => item.id !== id), presentation], assets }, `${files.length} Bilder wurden an „${current.title}“ angehängt.`);
    form.reset();
  };

  const exportZip = async () => {
    setBusy(true); const zip = new JSZip(); let markerLocations = campaign.locations;
    try { const storedMarkers = localStorage.getItem(markersKey); if (storedMarkers) markerLocations = locationsSchema.parse(JSON.parse(storedMarkers)); } catch { /* invalid marker cache is ignored */ }
    const manifest = { version: 1, regions: campaign.regions, locations: markerLocations, presentations: campaign.presentations };
    zip.file('campaign.json', JSON.stringify(manifest, null, 2)); Object.entries(campaign.assets).forEach(([name, blob]) => zip.file(`assets/${name}`, blob));
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }); download(blob, `${campaignId}-backup.zip`); setBusy(false); setMessage('Kampagnen-Backup wurde exportiert.');
  };

  const importZip = async (file?: File) => {
    if (!file) return; setBusy(true);
    try {
      const zip = await JSZip.loadAsync(file); const manifestFile = zip.file('campaign.json'); if (!manifestFile) throw new Error('campaign.json fehlt.'); const raw = JSON.parse(await manifestFile.async('string')) as Record<string, unknown>;
      const next: StoredCampaign = { regions: regionSchema.array().parse(raw.regions), locations: locationSchema.array().parse(raw.locations), presentations: presentationsSchema.parse(raw.presentations), assets: {} };
      for (const [name, entry] of Object.entries(zip.files)) if (!entry.dir && name.startsWith('assets/')) next.assets[name.slice(7)] = await entry.async('blob');
      await saveStoredCampaign(campaignId, next); localStorage.setItem(markersKey, JSON.stringify(next.locations)); setCampaign(next); setMessage('Kampagnen-Backup wurde importiert. Seite wird neu geladen …'); setTimeout(() => window.location.reload(), 500);
    } catch (error) { setMessage(`Import fehlgeschlagen: ${error instanceof Error ? error.message : String(error)}`); setBusy(false); }
  };

  const adoptLegacy = async () => {
    setBusy(true);
    try { await adoptLegacyCampaign(campaignId); setMessage('Ältere Inhalte wurden übernommen. Seite wird neu geladen …'); setTimeout(() => window.location.reload(), 500); }
    catch (error) { setMessage(`Übernahme fehlgeschlagen: ${error instanceof Error ? error.message : String(error)}`); setBusy(false); }
  };

  return <div className="manager-backdrop"><section className="content-manager" role="dialog" aria-modal="true" aria-labelledby="manager-title"><header><div><span className="eyebrow">Lokale Verwaltung · nur in diesem Browser</span><h2 id="manager-title">Inhalte von „{campaignInfo.name}“</h2></div><button onClick={onClose} aria-label="Inhaltsmanager schließen">×</button></header>{message && <div className="manager-message" role="status">{message}</div>}<div className="manager-grid">
    <form onSubmit={addRegion}><h3>Karte hinzufügen</h3><label>Name<input name="name" required /></label><label>Kartenbild<input name="map" type="file" accept="image/*" required /></label><button disabled={busy}>Karte speichern</button></form>
    <form onSubmit={addPresentation}><h3>POI mit Slides hinzufügen</h3><label>Region<select name="region" required><option value="">Auswählen …</option>{allRegions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>POI-Name<input name="title" required /></label><label>Slides<input name="slides" type="file" accept="image/*" multiple required /></label><button disabled={busy}>POI speichern</button></form>
    <form onSubmit={appendSlides}><h3>Slides ergänzen</h3><label>POI<select name="presentation" required><option value="">Auswählen …</option>{allPresentations.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Weitere Slides<input name="slides" type="file" accept="image/*" multiple required /></label><button disabled={busy}>Slides anhängen</button></form>
    {legacy && <div className="backup-card legacy-card"><h3>Ältere Browser-Inhalte gefunden</h3><p>Aus einer früheren Version liegen {legacy.regions.length} Karten und {legacy.presentations.length} POIs (und eventuell gesetzte Marker) im Browser, die noch keiner Kampagne gehören.</p><button onClick={adoptLegacy} disabled={busy}>In „{campaignInfo.name}“ übernehmen</button></div>}
    <div className="backup-card"><h3>Sichern und übertragen</h3><p>{campaign.regions.length} lokale Karten · {campaign.presentations.length} lokale POIs · {Object.keys(campaign.assets).length} Dateien</p><button onClick={exportZip} disabled={busy}>Kampagne als ZIP exportieren</button><label className="import-label">ZIP importieren<input type="file" accept=".zip,application/zip" onChange={(event) => importZip(event.target.files?.[0])} disabled={busy} /></label></div>
  </div><footer><button onClick={() => window.location.reload()} disabled={busy}>Änderungen anwenden</button></footer></section></div>;
}

function download(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url); }
