import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapView } from './components/MapView';
import { PresentationViewer } from './components/PresentationViewer';
import { PresentationList } from './components/PresentationList';
import { useData } from './hooks/useData';
import { locationsSchema, type Location, type Presentation } from './types/data';

const STORED_LOCATIONS_KEY = 'erdnd-map-presenter.locations';

export default function App() {
  const data = useData();
  if (data.status === 'loading') return <div className="status">Kampagnendaten werden geladen …</div>;
  if (data.status === 'error') return <div className="status error"><h1>Datenfehler</h1><code>{data.message}</code></div>;
  const region = data.regions[0];
  const featuredFirstSlide = data.presentations.find((item) => item.id === region.featuredPresentationId)?.slides[0];
  return <Routes><Route path="/" element={<MapPage locations={data.locations} presentations={data.presentations} region={region} featuredFirstSlide={featuredFirstSlide} />} /><Route path="/location/:id" element={<PresentationPage presentations={data.presentations} />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}

function MapPage({ locations, presentations, region, featuredFirstSlide }: { locations: Location[]; presentations: Presentation[]; region: import('./types/data').Region; featuredFirstSlide?: string }) {
  const navigate = useNavigate();
  const [editorMode, setEditorMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [draftLocations, setDraftLocations] = useState<Location[]>(() => {
    try {
      const stored = localStorage.getItem(STORED_LOCATIONS_KEY);
      if (stored) return locationsSchema.parse(JSON.parse(stored));
    } catch { localStorage.removeItem(STORED_LOCATIONS_KEY); }
    return locations;
  });
  const open = (id: string) => navigate(`/location/${id}`);
  const selectedPresentation = useMemo(() => presentations.find((item) => item.id === selectedId), [presentations, selectedId]);
  useEffect(() => {
    if (!featuredFirstSlide) return;
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = featuredFirstSlide;
  }, [featuredFirstSlide]);
  useEffect(() => { localStorage.setItem(STORED_LOCATIONS_KEY, JSON.stringify(draftLocations)); }, [draftLocations]);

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

  return <div className="app"><header className="topbar"><div><span className="eyebrow">Karten-Präsentationssystem</span><h1>{region.name}</h1></div><div className="topbar-actions"><button className={editorMode ? 'editor-toggle active' : 'editor-toggle'} onClick={() => { setEditorMode((current) => !current); setSelectedId(undefined); }}>{editorMode ? 'Editor beenden' : 'Marker bearbeiten'}</button>{editorMode && <button className="export-button" onClick={exportLocations} disabled={draftLocations.length === 0}>JSON exportieren ({draftLocations.length})</button>}{region.featuredPresentationId && <button className="roundtable" onClick={() => open(region.featuredPresentationId!)}>{region.featuredLabel ?? 'Treffpunkt'}</button>}</div></header><div className="map-workspace"><PresentationList presentations={presentations} onOpen={selectOrOpen} editorMode={editorMode} selectedId={selectedId} /><MapView locations={draftLocations} onOpen={open} editorMode={editorMode} selectedName={selectedPresentation?.title} onPlace={placeMarker} mapSource={region.map} mapName={region.name} /></div></div>;
}

function PresentationPage({ presentations }: { presentations: Presentation[] }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const presentation = presentations.find((item) => item.id === id);
  const initialSlide = Math.max(Number(search.get('slide') ?? '1') - 1, 0);
  const onSlide = useCallback((index: number) => setSearch(index > 0 ? { slide: String(index + 1) } : {}, { replace: true }), [setSearch]);
  if (!presentation) return <div className="status error"><h1>Präsentation nicht gefunden</h1><code>{id}</code><button onClick={() => navigate('/')}>Zur Karte</button></div>;
  return <PresentationViewer presentation={presentation} initialSlide={initialSlide} onSlide={onSlide} onClose={() => navigate('/')} />;
}
