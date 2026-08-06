import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Presentation } from '../types/data';
import { clampSlideIndex } from '../utils/navigation';

type Props = { presentation: Presentation; initialSlide: number; onSlide: (index: number) => void; onClose: () => void };

export function PresentationViewer({ presentation, initialSlide, onSlide, onClose }: Props) {
  const [index, setIndex] = useState(clampSlideIndex(initialSlide, presentation.slides.length));
  const [loadedSource, setLoadedSource] = useState<string>();
  const [failedSource, setFailedSource] = useState<string>();
  const onSlideRef = useRef(onSlide);
  const move = (delta: number) => setIndex((current) => clampSlideIndex(current + delta, presentation.slides.length));
  const source = presentation.slides[index];
  const loaded = loadedSource === source;
  const failed = failedSource === source;

  useEffect(() => { onSlideRef.current = onSlide; }, [onSlide]);
  useEffect(() => { onSlideRef.current(index); }, [index]);
  useEffect(() => {
    const preload = [presentation.slides[index - 1], presentation.slides[index + 1]].filter(Boolean);
    preload.forEach((source) => { const image = new Image(); image.src = source; });
  }, [index, presentation.slides]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); move(1); }
      if (event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const handleStageClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    move(event.clientX < window.innerWidth / 2 ? -1 : 1);
  };
  const toggleFullscreen = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  return (
    <main className="viewer" onClick={handleStageClick}>
      <header className="viewer-header"><h1>{presentation.title}</h1><span>{index + 1} / {presentation.slides.length}</span></header>
      <div className="slide-stage">
        {!loaded && !failed && <div className="loading">Bild wird geladen …</div>}
        {failed ? <div className="image-error"><strong>Bild konnte nicht geladen werden.</strong><code>{source}</code></div> :
          <img className={loaded ? 'slide loaded' : 'slide'} src={source} alt={`${presentation.title}, Bild ${index + 1}`} loading="eager" fetchPriority="high" onLoad={() => setLoadedSource(source)} onError={() => setFailedSource(source)} />}
      </div>
      <nav className="viewer-controls" aria-label="Präsentationssteuerung">
        <button onClick={() => move(-1)} disabled={index === 0} aria-label="Vorheriges Bild">←</button>
        <button onClick={toggleFullscreen} aria-label="Vollbild umschalten">⛶</button>
        <button onClick={onClose} aria-label="Präsentation schließen">Karte</button>
        <button onClick={() => move(1)} disabled={index === presentation.slides.length - 1} aria-label="Nächstes Bild">→</button>
      </nav>
    </main>
  );
}
