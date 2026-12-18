import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createFolderSource, type ContentSource } from '../campaigns/sources';
import { fromDirectoryHandle, fromInputFiles, type DirectoryHandle } from '../campaigns/localFolder';
import { loadFolderHandle, saveFolderHandle } from '../storage/folderHandleStore';

type Picker = (options?: { id?: string; mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandle>;
const showDirectoryPicker = (window as unknown as { showDirectoryPicker?: Picker }).showDirectoryPicker;

type GateState =
  | { status: 'checking' }
  | { status: 'pick'; remembered?: DirectoryHandle; message?: string }
  | { status: 'ready'; source: ContentSource };

/**
 * Fragt nach dem lokalen Kampagnen-Ordner, bevor die App startet. Die Bilder werden direkt von der
 * Festplatte gelesen und nicht hochgeladen. Chrome und Edge merken sich den Ordner; nach dem Neuladen
 * genügt ein Klick, um den Zugriff erneut zu erlauben.
 */
export function FolderGate({ children }: { children: (source: ContentSource, changeFolder: () => void) => ReactNode }) {
  const [state, setState] = useState<GateState>({ status: 'checking' });
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const remembered = showDirectoryPicker ? await loadFolderHandle() : undefined;
      if (!active) return;
      if (remembered && (await remembered.queryPermission?.({ mode: 'read' })) === 'granted') {
        setState({ status: 'ready', source: createFolderSource(fromDirectoryHandle(remembered)) });
      } else {
        setState({ status: 'pick', remembered });
      }
    })().catch(() => active && setState({ status: 'pick' }));
    return () => { active = false; };
  }, []);

  const openHandle = async (handle: DirectoryHandle) => {
    await saveFolderHandle(handle);
    setState({ status: 'ready', source: createFolderSource(fromDirectoryHandle(handle)) });
  };
  const reconnect = async (handle: DirectoryHandle) => {
    const permission = (await handle.requestPermission?.({ mode: 'read' })) ?? 'granted';
    if (permission === 'granted') await openHandle(handle);
    else setState({ status: 'pick', remembered: handle, message: 'Der Zugriff wurde nicht erlaubt.' });
  };
  const pick = async () => {
    if (!showDirectoryPicker) { input.current?.click(); return; }
    try { await openHandle(await showDirectoryPicker({ id: 'map-presenter-campaigns', mode: 'read' })); }
    catch (error) { if ((error as Error)?.name !== 'AbortError') setState({ status: 'pick', message: `Ordner konnte nicht geöffnet werden: ${(error as Error)?.message ?? error}` }); }
  };
  const pickFromInput = (files: FileList | null) => {
    const folder = files && fromInputFiles(files);
    if (folder) setState({ status: 'ready', source: createFolderSource(folder) });
  };
  const changeFolder = () => setState((current) => ({ status: 'pick', remembered: current.status === 'pick' ? current.remembered : undefined }));

  if (state.status === 'checking') return <div className="status">Kampagnen-Ordner wird gesucht …</div>;
  if (state.status === 'ready') return <>{children(state.source, changeFolder)}</>;
  return <main className="campaign-home folder-gate">
    <header><span className="eyebrow">Map Presenter</span><h1>Kampagnen-Ordner öffnen</h1></header>
    <p>Wähle den Ordner mit deinen Kampagnen auf diesem Rechner. Karten und Bilder werden direkt von deiner Festplatte gelesen und <strong>nicht hochgeladen</strong>.</p>
    <p className="folder-hint">Das kann der Kampagnen-Ordner mit einem Unterordner pro Kampagne sein oder der Ordner einer einzelnen Kampagne (mit <code>data/</code> und <code>assets/</code>).</p>
    {state.message && <p className="manager-message" role="status">{state.message}</p>}
    <div className="folder-actions">
      {state.remembered && <button className="primary" onClick={() => reconnect(state.remembered!)}>„{state.remembered.name}“ wieder öffnen</button>}
      <button className={state.remembered ? '' : 'primary'} onClick={pick}>{state.remembered ? 'Anderen Ordner wählen' : 'Ordner wählen'}</button>
    </div>
    {!showDirectoryPicker && <p className="folder-hint">Dieser Browser kann sich den Ordner nicht merken. In Chrome oder Edge reicht nach dem ersten Mal ein Klick.</p>}
    <input ref={input} type="file" hidden multiple onChange={(event) => pickFromInput(event.target.files)} {...{ webkitdirectory: '', directory: '' }} />
  </main>;
}
