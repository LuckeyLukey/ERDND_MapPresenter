import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapView } from './components/MapView';
import { PresentationViewer } from './components/PresentationViewer';
import { PresentationList } from './components/PresentationList';
import { ContentManager } from './components/ContentManager';
import { CampaignHome } from './components/CampaignHome';
import { useCampaigns } from './hooks/useCampaigns';
import { useData } from './hooks/useData';
import { locationsSchema, type Location, type Presentation } from './types/data';
import type { Region } from './types/data';
import type { CampaignSummary } from './campaigns/campaigns';
import { contentForRegion } from './utils/regions';
import { dropDuplicateMarkers } from './utils/markers';
import { markerVisibility, setMarkerVisibility } from './utils/visibility';
import { markersStorageKey, mergeById } from './storage/campaignStore';
import { FolderGate } from './components/FolderGate';
import { ContentSourceContext, folderModeOnly, useContentSource } from './campaigns/sources';

export default function App() {
  if (!folderModeOnly) return <Campaigns />;
  return <FolderGate>{(source, changeFolder) => <ContentSourceContext.Provider value={source}><Campaigns onChangeFolder={changeFolder} /></ContentSourceContext.Provider>}</FolderGate>;
}

/** Bei Betrieb ohne eigenen Server (z. B. Cloudflare Pages) lässt sich der lokale Ordner hierüber wechseln. */
type FolderProps = { onChangeFolder?: () => void };

function Campaigns({ onChangeFolder }: FolderProps) {
  const state = useCampaigns();
  if (state.status === 'loading') return <div className="status">Kampagnen werden geladen …</div>;
  if (state.status === 'error') return <div className="status error"><h1>Kampagnen konnten nicht geladen werden</h1><code>{state.message}</code>{onChangeFolder && <button onClick={onChangeFolder}>Anderen Ordner wählen</button>}</div>;
  return <Routes><Route path="/" element={<CampaignHome campaigns={state.campaigns} onChangeFolder={onChangeFolder} />} /><Route path="/:campaignId/*" element={<CampaignRoute campaigns={state.campaigns} onChangeFolder={onChangeFolder} />} /></Routes>;
}

function CampaignRoute({ campaigns, onChangeFolder }: { campaigns: CampaignSummary[] } & FolderProps) {
  const { campaignId } = useParams();
  const { pathname, search } = useLocation();
  const campaign = campaigns.find((item) => item.id === campaignId);
  // Alte Links ohne Kampagne (z. B. /location/xyz) führen bei nur einer Kampagne weiterhin ans Ziel.
  if (!campaign && campaigns.length === 1) return <Navigate to={`/${campaigns[0].id}${pathname}${search}`} replace />;
  if (!campaign) return <div className="status error"><h1>Kampagne nicht gefunden</h1><code>{campaignId}</code><Link className="status-link" to="/">Zur Kampagnenübersicht</Link>{onChangeFolder && <button onClick={onChangeFolder}>Anderen Ordner wählen</button>}</div>;
  return <CampaignApp key={campaign.id} campaign={campaign} canSwitch={campaigns.length > 1} onChangeFolder={onChangeFolder} />;
}

function CampaignApp({ campaign, canSwitch, onChangeFolder }: { campaign: CampaignSummary; canSwitch: boolean } & FolderProps) {
  const data = useData(campaign.id);
  const [managerOpen, setManagerOpen] = useState(false);
  useEffect(() => { document.title = `${campaign.name} – Map Presenter`; }, [campaign.name]);
  if (data.status === 'loading') return <div className="status">Kampagnendaten werden geladen …</div>;
  if (data.status === 'error') return <div className="status error"><h1>Datenfehler in „{campaign.name}“</h1><code>{data.message}</code></div>;
  const base = `/${campaign.id}`;
  return <><Routes><Route index element={<MapPage campaign={campaign} base={base} canSwitch={canSwitch} onChangeFolder={onChangeFolder} locations={data.locations} presentations={data.presentations} regions={data.regions} onManage={() => setManagerOpen(true)} />} /><Route path="location/:id" element={<PresentationPage base={base} presentations={data.presentations} />} /><Route path="*" element={<Navigate to={base} replace />} /></Routes>{managerOpen && <ContentManager campaign={campaign} baseRegions={data.regions} basePresentations={data.presentations} onClose={() => setManagerOpen(false)} />}</>;
}

type MapPageProps = { campaign: CampaignSummary; base: string; canSwitch: boolean; locations: Location[]; presentations: Presentation[]; regions: Region[]; onManage: () => void } & FolderProps;

function MapPage({ campaign, base, canSwitch, locations, presentations, regions, onManage, onChangeFolder }: MapPageProps) {
  const navigate = useNavigate();
  const source = useContentSource();
  const [saveState, setSaveState] = useState<{ status: 'idle' | 'saving' | 'saved' } | { status: 'error'; message: string }>({ status: 'idle' });
  const [search, setSearch] = useSearchParams();
  const markersKey = markersStorageKey(campaign.id);
  const requestedRegion = search.get('region');
  const region: Region | undefined = regions.find((item) => item.id === requestedRegion) ?? regions[0];
  const featuredFirstSlide = presentations.find((item) => item.id === region?.featuredPresentationId)?.slides[0];
  const [editorMode, setEditorMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [draftLocations, setDraftLocations] = useState<Location[]>(() => {
    try {
      const stored = localStorage.getItem(markersKey);
      if (stored) return dropDuplicateMarkers(mergeById(locations, locationsSchema.parse(JSON.parse(stored))), presentations);
    } catch { localStorage.removeItem(markersKey); }
    return dropDuplicateMarkers(locations, presentations);
  });
  const regionContent = useMemo(() => contentForRegion(region?.id ?? '', draftLocations, presentations), [region?.id, draftLocations, presentations]);
  const visibility = useMemo(() => markerVisibility(regionContent.locations), [regionContent.locations]);
  const open = (id: string) => navigate(`${base}/location/${id}`);
  const selectedPresentation = useMemo(() => presentations.find((item) => item.id === selectedId), [presentations, selectedId]);
  useEffect(() => {
    if (!featuredFirstSlide) return;
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = featuredFirstSlide;
  }, [featuredFirstSlide]);
  useEffect(() => { localStorage.setItem(markersKey, JSON.stringify(draftLocations)); }, [markersKey, draftLocations]);
  useEffect(() => { setSelectedId(undefined); }, [region?.id]);

  const selectOrOpen = (id: string) => editorMode ? setSelectedId(id) : open(id);
  const placeMarker = (x: number, y: number) => {
    if (!selectedPresentation) return;
    // Beim Verschieben bleibt ein versteckter Ort versteckt.
    const visible = visibility.get(selectedPresentation.id) ?? true;
    const location: Location = { id: selectedPresentation.id, name: selectedPresentation.title, region: selectedPresentation.region, x, y, presentationId: selectedPresentation.id, visible, category: 'other' };
    setDraftLocations((current) => [...current.filter((item) => item.id !== location.id), location]);
  };
  const toggleVisibility = (presentationId: string, visible: boolean) => setDraftLocations((current) => setMarkerVisibility(current, presentationId, visible));
  const sortedLocations = () => [...draftLocations].sort((left, right) => left.name.localeCompare(right.name, 'de'));
  const saveLocations = async () => {
    if (!source.saveJson) return;
    setSaveState({ status: 'saving' });
    try {
      await source.saveJson(campaign.id, 'data/locations.json', sortedLocations());
      setSaveState({ status: 'saved' });
    } catch (error) {
      setSaveState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  };
  useEffect(() => { setSaveState((current) => current.status === 'saved' ? { status: 'idle' } : current); }, [draftLocations]);
  const exportLocations = () => {
    const sorted = sortedLocations();
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(sorted, null, 2)}\n`], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'locations.json'; anchor.click();
    URL.revokeObjectURL(url);
  };
  const switchRegion = (regionId: string) => setSearch(regionId === regions[0].id ? {} : { region: regionId });

  const folderButton = onChangeFolder && <button className="manage-button" onClick={onChangeFolder} title="Anderen Kampagnen-Ordner auf diesem Rechner öffnen">Ordner</button>;
  const eyebrow = canSwitch ? <Link className="eyebrow campaign-link" to="/" title="Andere Kampagne wählen">{campaign.name} ▾</Link> : <span className="eyebrow">{campaign.name}</span>;
  if (!region) {
    return <div className="app"><header className="topbar"><div className="region-heading">{eyebrow}<h1>Noch keine Karte</h1></div><div className="topbar-actions">{folderButton}<button className="manage-button" onClick={onManage}>Inhalte</button></div></header><div className="status empty-campaign"><p>Diese Kampagne enthält noch keine Karte.</p><p>Lade eine Karte über <strong>Inhalte</strong> hoch oder trage sie in <code>data/regions.json</code> im Kampagnenordner ein.</p><button onClick={onManage}>Inhalte öffnen</button></div></div>;
  }
  return <div className="app"><header className="topbar"><div className="region-heading">{eyebrow}{regions.length > 1 ? <select className="region-select" aria-label="Karte auswählen" value={region.id} onChange={(event) => switchRegion(event.target.value)}>{regions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select> : <h1>{region.name}</h1>}</div><div className="topbar-actions">{folderButton}<button className="manage-button" onClick={onManage}>Inhalte</button><button className={editorMode ? 'editor-toggle active' : 'editor-toggle'} onClick={() => { setEditorMode((current) => !current); setSelectedId(undefined); }}>{editorMode ? 'Editor beenden' : 'Marker bearbeiten'}</button>{editorMode && source.saveJson && <button className="export-button" onClick={saveLocations} disabled={draftLocations.length === 0 || saveState.status === 'saving'} title={saveState.status === 'error' ? saveState.message : 'Schreibt data/locations.json in den Ordner der Kampagne'}>{saveState.status === 'saving' ? 'Speichert …' : saveState.status === 'saved' ? 'Gespeichert ✓' : saveState.status === 'error' ? 'Speichern fehlgeschlagen' : `Im Ordner speichern (${draftLocations.length})`}</button>}{editorMode && <button className="export-button" onClick={exportLocations} disabled={draftLocations.length === 0}>{source.saveJson ? 'JSON' : `JSON exportieren (${draftLocations.length})`}</button>}{editorMode && saveState.status === 'error' && <span className="save-error" role="alert">{saveState.message}</span>}{region.featuredPresentationId && <button className="roundtable" onClick={() => open(region.featuredPresentationId!)}>{region.featuredLabel ?? 'Treffpunkt'}</button>}</div></header><div className="map-workspace"><PresentationList presentations={regionContent.presentations} onOpen={selectOrOpen} editorMode={editorMode} selectedId={selectedId} visibility={visibility} onToggleVisibility={toggleVisibility} excludedIds={['intro', region.featuredPresentationId ?? '']} /><MapView locations={regionContent.locations} onOpen={open} editorMode={editorMode} selectedName={selectedPresentation?.title} onPlace={placeMarker} mapSource={region.map} mapName={region.name} /></div></div>;
}

function PresentationPage({ base, presentations }: { base: string; presentations: Presentation[] }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const presentation = presentations.find((item) => item.id === id);
  const initialSlide = Math.max(Number(search.get('slide') ?? '1') - 1, 0);
  const onSlide = useCallback((index: number) => setSearch(index > 0 ? { slide: String(index + 1) } : {}, { replace: true }), [setSearch]);
  if (!presentation) return <div className="status error"><h1>Präsentation nicht gefunden</h1><code>{id}</code><button onClick={() => navigate(base)}>Zur Karte</button></div>;
  const mapUrl = `${base}?region=${encodeURIComponent(presentation.region)}`;
  return <PresentationViewer presentation={presentation} initialSlide={initialSlide} onSlide={onSlide} onClose={() => navigate(mapUrl)} />;
}
