import type { MouseEvent } from 'react';
import type { Location } from '../types/data';
import { toNormalizedPosition } from '../utils/coordinates';

type Props = {
  locations: Location[];
  onOpen: (id: string, marker?: HTMLButtonElement) => void;
  editorMode?: boolean;
  selectedName?: string;
  onPlace?: (x: number, y: number) => void;
  mapSource: string;
  mapName: string;
};

export function MapView({ locations, onOpen, editorMode = false, selectedName, onPlace, mapSource, mapName }: Props) {
  const handleMapClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!editorMode || !selectedName || !onPlace) return;
    const image = event.currentTarget.querySelector('img');
    if (!image) return;
    const position = toNormalizedPosition(event.clientX, event.clientY, image.getBoundingClientRect());
    onPlace(position.x, position.y);
  };

  return (
    <main className={editorMode ? 'map-shell editing' : 'map-shell'}>
      <div className="map-frame" onClick={handleMapClick}>
        <img className="map-image" src={mapSource} alt={`Karte von ${mapName}`} />
        {locations.filter((location) => location.visible || editorMode).map((location) => (
          <button
            className={location.visible ? 'marker' : 'marker hidden-marker'}
            key={location.id}
            style={{ left: `${location.x}%`, top: `${location.y}%` }}
            onClick={(event) => { event.stopPropagation(); if (!editorMode) onOpen(location.presentationId, event.currentTarget); }}
            aria-label={location.visible ? location.name : `${location.name} (versteckt)`}
            title={location.visible ? location.name : `${location.name} (versteckt)`}
          ><span aria-hidden="true">◆</span><span className="marker-label">{location.name}</span></button>
        ))}
        {editorMode && <div className="editor-banner">{selectedName ? `Position setzen: ${selectedName}` : 'Zuerst einen POI aus der Liste auswählen'}</div>}
      </div>
    </main>
  );
}
