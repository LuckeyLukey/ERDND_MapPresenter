import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapView } from './components/MapView';
import { PresentationViewer } from './components/PresentationViewer';
import { PresentationList } from './components/PresentationList';
import { ContentManager } from './components/ContentManager';
import { useData } from './hooks/useData';
import { locationsSchema, type Location, type Presentation } from './types/data';
import type { Region } from './types/data';
import { contentForRegion } from './utils/regions';
import { mergeById } from './storage/campaignStore';

const STORED_LOCATIONS_KEY = 'erdnd-map-presenter.locations';

export default function App() {
  const data = useData();
  const [managerOpen, setManagerOpen] = useState(false);
  if (data.status === 'loading') return <div className="status">Kampagnendaten werden geladen …</div>;
  if (data.status === 'error') return <div className="status error"><h1>Datenfehler</h1><code>{data.message}</code></div>;
  return <><Routes><Route path="/" element={<MapPage locations={data.locations} presentations={data.presentations} regions={data.regions} onManage={() => setManagerOpen(true)} />} /><Route path="/location/:id" element={<PresentationPage presentations={data.presentations} />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>{managerOpen && <ContentManager baseRegions={data.regions} basePresentations={data.presentations} onClose={() => setManagerOpen(false)} />}</>;
}

function MapPage({ locations, presentations, regions, onManage }: { locations: Location[]; presentations: Presentation[]; regions: Region[]; onManage: () => void }) {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const requestedRegion = search.get('region');
  const region = regions.find((item) => item.id === requestedRegion) ?? regions[0];
  const featuredFirstSlide = presentations.find((item) => item.id === region.featuredPresentationId)?.slides[0];
  const [editorMode, setEditorMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [draftLocations, setDraftLocations] = useState<Location[]>(() => {
    try {
      const stored = localStorage.getItem(STORED_LOCATIONS_KEY);
      if (stored) return mergeById(locations, locationsSchema.parse(JSON.parse(stored)));
    } catch { localStorage.removeItem(STORED_LOCATIONS_KEY); }
    return locations;
  });
  const regionContent = useMemo(() => contentForRegion(region.id, draftLocations, presentations), [region.id, draftLocations, presentations]);
  const open = (id: string) => navigate(`/location/${id}`);
  const selectedPresentation = useMemo(() => presentations.find((item) => item.id === selectedId), [presentations, selectedId]);
  useEffect(() => {
    if (!featuredFirstSlide) return;
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = featuredFirstSlide;
  }, [featuredFirstSlide]);
  useEffect(() => { localStorage.setItem(STORED_LOCATIONS_KEY, JSON.stringify(draftLocations)); }, [draftLocations]);
  useEffect(() => { setSelectedId(undefined); }, [region.id]);

  const selectOrOpen = (id: string) => editorMode ? setSelectedId(id) : open(id);
  const placeMarker = (x: number, y: number) => {
    if (!selectedPresentation) return;
    const location: Location = { id: selectedPresentation.id, name: selectedPresentation.title, region: selectedPresentation.region, x, y, presentationId: selectedPresentation.id, visible: true, category: 'other' };
    setDraftLocations((current) => [...current.filter((item) => item.id !== location.id), location]);
  };
  const exportLocations = () => {
    const sorted = [...draftLocations].sort((left, right) => left.name.localeCompare(right.name, 'de'));
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(sorted, null, 2)}\n`], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'locations.json'; anchor.click();
    URL.revokeObjectURL(url);
  };
  const switchRegion = (regionId: string) => setSearch(regionId === regions[0].id ? {} : { region: regionId });

  return <div className="app"><header className="topbar"><div className="region-heading"><span className="eyebrow">Karten-Präsentationssystem</span>{regions.length > 1 ? <select className="region-select" aria-label="Karte auswählen" value={region.id} onChange={(event) => switchRegion(event.target.value)}>{regions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select> : <h1>{region.name}</h1>}</div><div className="topbar-actions"><button className="manage-button" onClick={onManage}>Inhalte</button><button className={editorMode ? 'editor-toggle active' : 'editor-toggle'} onClick={() => { setEditorMode((current) => !current); setSelectedId(undefined); }}>{editorMode ? 'Editor beenden' : 'Marker bearbeiten'}</button>{editorMode && <button className="export-button" onClick={exportLocations} disabled={draftLocations.length === 0}>JSON exportieren ({draftLocations.length})</button>}{region.featuredPresentationId && <button className="roundtable" onClick={() => open(region.featuredPresentationId!)}>{region.featuredLabel ?? 'Treffpunkt'}</button>}</div></header><div className="map-workspace"><PresentationList presentations={regionContent.presentations} onOpen={selectOrOpen} editorMode={editorMode} selectedId={selectedId} excludedIds={['intro', region.featuredPresentationId ?? '']} /><MapView locations={regionContent.locations} onOpen={open} editorMode={editorMode} selectedName={selectedPresentation?.title} onPlace={placeMarker} mapSource={region.map} mapName={region.name} /></div></div>;
}

function PresentationPage({ presentations }: { presentations: Presentation[] }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const presentation = presentations.find((item) => item.id === id);
  const initialSlide = Math.max(Number(search.get('slide') ?? '1') - 1, 0);
  const onSlide = useCallback((index: number) => setSearch(index > 0 ? { slide: String(index + 1) } : {}, { replace: true }), [setSearch]);
  if (!presentation) return <div className="status error"><h1>Präsentation nicht gefunden</h1><code>{id}</code><button onClick={() => navigate('/')}>Zur Karte</button></div>;
  const mapUrl = `/?region=${encodeURIComponent(presentation.region)}`;
  return <PresentationViewer presentation={presentation} initialSlide={initialSlide} onSlide={onSlide} onClose={() => navigate(mapUrl)} />;
}
