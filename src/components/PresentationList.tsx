import { useMemo, useState } from 'react';
import type { Presentation } from '../types/data';

type Props = {
  presentations: Presentation[];
  onOpen: (id: string) => void;
  editorMode?: boolean;
  selectedId?: string;
  excludedIds?: string[];
  /** Sichtbarkeit je Präsentation; Orte ohne gesetzten Marker fehlen. */
  visibility?: ReadonlyMap<string, boolean>;
  onToggleVisibility?: (id: string, visible: boolean) => void;
};

export function PresentationList({ presentations, onOpen, editorMode = false, selectedId, excludedIds = ['intro', 'tafelrunde'], visibility, onToggleVisibility }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(true);
  const visiblePresentations = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('de');
    return presentations
      .filter((presentation) => !excludedIds.includes(presentation.id))
      .filter((presentation) => presentation.title.toLocaleLowerCase('de').includes(normalizedQuery))
      .sort((left, right) => left.title.localeCompare(right.title, 'de'));
  }, [presentations, query, excludedIds]);

  return (
    <aside className={open ? 'poi-panel open' : 'poi-panel'} aria-label="Ortsauswahl">
      <button className="poi-toggle" onClick={() => setOpen((current) => !current)} aria-expanded={open}>
        <span>Orte</span><span aria-hidden="true">{open ? '‹' : '›'}</span>
      </button>
      {open && <div className="poi-content">
        <label htmlFor="poi-search">Ort auswählen</label>
        <input id="poi-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="POI suchen …" />
        <div className="poi-count">{visiblePresentations.length} Orte</div>
        <ul>
          {visiblePresentations.map((presentation) => <li key={presentation.id} className={visibility?.get(presentation.id) === false ? 'hidden-on-map' : undefined}>
            <button className={selectedId === presentation.id ? 'poi-open selected' : 'poi-open'} onClick={() => onOpen(presentation.id)} aria-pressed={editorMode ? selectedId === presentation.id : undefined}>{presentation.title}<span>{presentation.slides.length}</span></button>
            {onToggleVisibility && visibility?.has(presentation.id) && <VisibilityToggle title={presentation.title} visible={visibility.get(presentation.id)!} onToggle={(visible) => onToggleVisibility(presentation.id, visible)} />}
          </li>)}
        </ul>
        {visiblePresentations.length === 0 && <p className="poi-empty">Kein passender Ort gefunden.</p>}
      </div>}
      {open && editorMode && <div className="editor-hint">POI auswählen, dann auf die Karte klicken.</div>}
    </aside>
  );
}

function VisibilityToggle({ title, visible, onToggle }: { title: string; visible: boolean; onToggle: (visible: boolean) => void }) {
  return <button className="poi-visibility" onClick={() => onToggle(!visible)} aria-label={visible ? `${title} auf der Karte verstecken` : `${title} auf der Karte zeigen`} title={visible ? 'Auf der Karte verstecken' : 'Auf der Karte zeigen'}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="2.8" />{!visible && <path d="M4 20 20 4" />}
    </svg>
  </button>;
}
