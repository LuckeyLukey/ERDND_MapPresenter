import { useMemo, useState } from 'react';
import type { Presentation } from '../types/data';

type Props = {
  presentations: Presentation[];
  onOpen: (id: string) => void;
  editorMode?: boolean;
  selectedId?: string;
  excludedIds?: string[];
};

export function PresentationList({ presentations, onOpen, editorMode = false, selectedId, excludedIds = ['intro', 'tafelrunde'] }: Props) {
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
          {visiblePresentations.map((presentation) => <li key={presentation.id}>
            <button className={selectedId === presentation.id ? 'selected' : undefined} onClick={() => onOpen(presentation.id)} aria-pressed={editorMode ? selectedId === presentation.id : undefined}>{presentation.title}<span>{presentation.slides.length}</span></button>
          </li>)}
        </ul>
        {visiblePresentations.length === 0 && <p className="poi-empty">Kein passender Ort gefunden.</p>}
      </div>}
      {open && editorMode && <div className="editor-hint">POI auswählen, dann auf die Karte klicken.</div>}
    </aside>
  );
}
