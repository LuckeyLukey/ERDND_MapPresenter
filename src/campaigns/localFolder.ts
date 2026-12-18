/**
 * Lesezugriff auf einen Ordner, den der Nutzer im Browser ausgewählt hat. Die Dateien werden nie
 * hochgeladen: Der Browser liest sie direkt von der Festplatte.
 *
 * Zwei Varianten:
 * - fromDirectoryHandle: File System Access API (Chrome, Edge). Der Ordner kann gemerkt werden.
 * - fromFileEntries: <input type="file" webkitdirectory> (alle Browser). Muss nach jedem Neuladen neu gewählt werden.
 */
export interface LocalFolder {
  readonly name: string;
  /** Namen der Unterordner unter `path` (Pfad als Segmentliste, [] = Wurzel). */
  listDirectories(path: string[]): Promise<string[]>;
  /** Datei unter `path` oder undefined, wenn sie fehlt. Groß-/Kleinschreibung wird wie unter Windows ignoriert, wenn kein exakter Treffer existiert. */
  getFile(path: string[]): Promise<File | undefined>;
}

/** Minimale Typen der File System Access API, soweit sie nicht in lib.dom enthalten sind. */
export type PermissionMode = { mode: 'read' | 'readwrite' };
export type DirectoryHandle = FileSystemDirectoryHandle & {
  values(): AsyncIterable<FileSystemDirectoryHandle | FileSystemFileHandle>;
  queryPermission?(descriptor: PermissionMode): Promise<PermissionState>;
  requestPermission?(descriptor: PermissionMode): Promise<PermissionState>;
};

type Entry = { kind: 'file'; handle: FileSystemFileHandle } | { kind: 'directory'; handle: DirectoryHandle };

export function fromDirectoryHandle(root: DirectoryHandle): LocalFolder {
  const listings = new Map<DirectoryHandle, Promise<Map<string, Entry>>>();
  const list = (directory: DirectoryHandle) => {
    let listing = listings.get(directory);
    if (!listing) {
      listing = (async () => {
        const entries = new Map<string, Entry>();
        for await (const handle of directory.values()) {
          entries.set(handle.name, handle.kind === 'file' ? { kind: 'file', handle: handle as FileSystemFileHandle } : { kind: 'directory', handle: handle as DirectoryHandle });
        }
        return entries;
      })();
      listings.set(directory, listing);
    }
    return listing;
  };
  const find = async (directory: DirectoryHandle, name: string) => {
    const entries = await list(directory);
    const exact = entries.get(name);
    if (exact) return exact;
    const lower = name.toLowerCase();
    for (const [key, entry] of entries) if (key.toLowerCase() === lower) return entry;
    return undefined;
  };
  const directoryAt = async (path: string[]) => {
    let current: DirectoryHandle | undefined = root;
    for (const segment of path) {
      const entry: Entry | undefined = await find(current, segment);
      current = entry?.kind === 'directory' ? entry.handle : undefined;
      if (!current) return undefined;
    }
    return current;
  };
  return {
    name: root.name,
    async listDirectories(path) {
      const directory = await directoryAt(path);
      if (!directory) return [];
      return [...(await list(directory)).values()].filter((entry) => entry.kind === 'directory').map((entry) => entry.handle.name);
    },
    async getFile(path) {
      if (path.length === 0) return undefined;
      const directory = await directoryAt(path.slice(0, -1));
      const entry = directory && await find(directory, path[path.length - 1]);
      return entry?.kind === 'file' ? entry.handle.getFile() : undefined;
    },
  };
}

/**
 * Ordner aus einer Dateiliste, z. B. von <input type="file" webkitdirectory>.
 * `path` ist der Pfad relativ zum gewählten Ordner, ohne dessen Namen.
 */
export function fromFileEntries(name: string, entries: Iterable<{ path: string; file: File }>): LocalFolder {
  const files = new Map<string, File>();
  const lowerFiles = new Map<string, File>();
  const directories = new Map<string, Set<string>>();
  for (const { path, file } of entries) {
    const segments = path.split('/').filter(Boolean);
    const key = segments.join('/');
    files.set(key, file);
    lowerFiles.set(key.toLowerCase(), file);
    for (let depth = 0; depth < segments.length - 1; depth += 1) {
      const parent = segments.slice(0, depth).join('/');
      if (!directories.has(parent)) directories.set(parent, new Set());
      directories.get(parent)!.add(segments[depth]);
    }
  }
  return {
    name,
    async listDirectories(path) { return [...(directories.get(path.join('/')) ?? [])]; },
    async getFile(path) {
      const key = path.join('/');
      return files.get(key) ?? lowerFiles.get(key.toLowerCase());
    },
  };
}

/** Liest die Auswahl eines <input type="file" webkitdirectory>. Der erste Pfadteil ist der Name des gewählten Ordners. */
export function fromInputFiles(fileList: FileList | File[]): LocalFolder | undefined {
  const all = [...fileList];
  if (all.length === 0) return undefined;
  const rootName = (all[0].webkitRelativePath || all[0].name).split('/')[0];
  return fromFileEntries(rootName, all.map((file) => ({ path: (file.webkitRelativePath || file.name).split('/').slice(1).join('/'), file })));
}

/** Zerlegt einen Pfad aus den JSON-Dateien in Segmente. Pfade, die den Ordner verlassen würden, ergeben undefined. */
export function toSegments(value: string): string[] | undefined {
  const segments = value.replace(/\\/gu, '/').split('/').filter((segment) => segment && segment !== '.');
  if (segments.length === 0 || segments.includes('..')) return undefined;
  return segments;
}
