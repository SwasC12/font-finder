import { Injectable } from '@angular/core';
import { BehaviorSubject, map, shareReplay } from 'rxjs';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export interface FontEntry {
  id: string;
  cssName: string;
  fileName: string;
  displayName: string;
  type: 'asset' | 'imported';
  favorite: boolean;
  categories: string[];
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type SortMode = 'name-asc' | 'name-desc' | 'fav-first' | 'type';

function toCssName(id: string): string {
  return 'ff-' + id.replace(/[^a-zA-Z0-9]/g, '-');
}

const STORAGE_KEYS = {
  FAVORITES: 'ff_favorites',
  CATEGORIES: 'ff_categories',
  FONT_CATEGORIES: 'ff_font_categories',
  IMPORTED_FONTS: 'ff_imported_fonts',
  RECENTLY_VIEWED: 'ff_recently_viewed',
};

const COLORS = ['#e74c3c','#e67e22','#f1c40f','#2ecc71','#1abc9c','#3498db','#9b59b6','#e91e63'];

@Injectable({ providedIn: 'root' })
export class FontService {
  private fontsSubject = new BehaviorSubject<FontEntry[]>([]);
  private categoriesSubject = new BehaviorSubject<Category[]>([]);
  private recentlyViewedSubject = new BehaviorSubject<string[]>([]);

  fonts$ = this.fontsSubject.asObservable().pipe(shareReplay(1));
  categories$ = this.categoriesSubject.asObservable().pipe(shareReplay(1));
  recentlyViewed$ = this.recentlyViewedSubject.asObservable().pipe(shareReplay(1));
  favouriteCount$ = this.fonts$.pipe(map(fonts => fonts.filter(f => f.favorite).length));

  private loadedFacesCache = new Set<string>();
  private importedFontData = new Map<string, string>();

  constructor() { this.init(); }

  private async init() {
    this.categoriesSubject.next(this.loadCategories());
    this.recentlyViewedSubject.next(this.loadRecentlyViewed());

    const favorites = this.loadFavoriteIds();
    const fontCategories = this.loadFontCategories();
    const importedFonts = this.loadImportedFontsMetadata();

    const manifestResp = await fetch('assets/fonts-manifest.json');
    const manifest: { fileName: string; displayName: string }[] = await manifestResp.json();

    const assetFonts: FontEntry[] = manifest.map(m => {
      const id = 'asset_' + m.fileName;
      return { id, cssName: toCssName(id), fileName: m.fileName, displayName: m.displayName, type: 'asset', favorite: favorites.has(id), categories: fontCategories[id] || [] };
    });

    const importedEntries: FontEntry[] = importedFonts.map(imp => ({
      ...imp, cssName: imp.cssName ?? toCssName(imp.id), favorite: favorites.has(imp.id), categories: fontCategories[imp.id] || [],
    }));

    this.fontsSubject.next([...assetFonts, ...importedEntries]);

    for (const imp of importedFonts) {
      const data = await this.getFromIndexedDB(imp.id);
      if (data) this.importedFontData.set(imp.id, data);
    }
  }

  getFontById(id: string): FontEntry | undefined {
    return this.fontsSubject.value.find(f => f.id === id);
  }

  async loadFontFace(font: FontEntry): Promise<void> {
    if (this.loadedFacesCache.has(font.id)) return;
    let src: string;
    if (font.type === 'asset') {
      src = `url(assets/fonts/${encodeURIComponent(font.fileName)})`;
    } else {
      const dataUrl = this.importedFontData.get(font.id);
      if (!dataUrl) return;
      src = `url(${dataUrl})`;
    }
    try {
      const face = new FontFace(font.cssName, src);
      await face.load();
      (document.fonts as any).add(face);
      this.loadedFacesCache.add(font.id);
    } catch (e) {
      console.warn('Could not load font', font.displayName, e);
    }
  }

  async preloadAllFonts(): Promise<void> {
    const fonts = this.fontsSubject.value;
    const BATCH = 6;
    for (let i = 0; i < fonts.length; i += BATCH) {
      const batch = fonts.slice(i, i + BATCH);
      await Promise.all(batch.map(f => this.loadFontFace(f)));
    }
  }

  recordView(id: string): void {
    const current = this.loadRecentlyViewed();
    const updated = [id, ...current.filter(x => x !== id)].slice(0, 8);
    this.recentlyViewedSubject.next(updated);
    localStorage.setItem(STORAGE_KEYS.RECENTLY_VIEWED, JSON.stringify(updated));
  }

  toggleFavorite(id: string): void {
    const fonts = this.fontsSubject.value.map(f =>
      f.id === id ? { ...f, favorite: !f.favorite } : f
    );
    this.fontsSubject.next(fonts);
    this.saveFavoriteIds(fonts.filter(f => f.favorite).map(f => f.id));
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  }

  addCategory(name: string): Category {
    const cats = this.categoriesSubject.value;
    const color = COLORS[cats.length % COLORS.length];
    const cat: Category = { id: 'cat_' + Date.now(), name, color };
    const updated = [...cats, cat];
    this.categoriesSubject.next(updated);
    this.saveCategories(updated);
    return cat;
  }

  deleteCategory(catId: string): void {
    const updated = this.categoriesSubject.value.filter(c => c.id !== catId);
    this.categoriesSubject.next(updated);
    this.saveCategories(updated);
    const fonts = this.fontsSubject.value.map(f => ({ ...f, categories: f.categories.filter(c => c !== catId) }));
    this.fontsSubject.next(fonts);
    this.saveFontCategories(fonts);
  }

  toggleFontCategory(fontId: string, catId: string): void {
    const fonts = this.fontsSubject.value.map(f => {
      if (f.id !== fontId) return f;
      const has = f.categories.includes(catId);
      return { ...f, categories: has ? f.categories.filter(c => c !== catId) : [...f.categories, catId] };
    });
    this.fontsSubject.next(fonts);
    this.saveFontCategories(fonts);
  }

  async deleteImportedFont(id: string): Promise<void> {
    const fonts = this.fontsSubject.value.filter(f => f.id !== id);
    this.fontsSubject.next(fonts);
    this.saveFavoriteIds(fonts.filter(f => f.favorite).map(f => f.id));
    this.saveFontCategories(fonts);
    this.importedFontData.delete(id);
    this.loadedFacesCache.delete(id);
    const imported = this.loadImportedFontsMetadata().filter(f => f.id !== id);
    localStorage.setItem(STORAGE_KEYS.IMPORTED_FONTS, JSON.stringify(imported));
    try {
      const db = await this.openDB();
      const tx = db.transaction('fonts', 'readwrite');
      tx.objectStore('fonts').delete(id);
    } catch {}
  }

  applySortMode(fonts: FontEntry[], mode: SortMode): FontEntry[] {
    const sorted = [...fonts];
    switch (mode) {
      case 'name-asc':  return sorted.sort((a, b) => a.displayName.localeCompare(b.displayName));
      case 'name-desc': return sorted.sort((a, b) => b.displayName.localeCompare(a.displayName));
      case 'fav-first': return sorted.sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
      case 'type':      return sorted.sort((a, b) => a.fileName.split('.').pop()!.localeCompare(b.fileName.split('.').pop()!));
      default:          return sorted;
    }
  }

  async shareFont(font: FontEntry): Promise<void> {
    let base64Data: string;
    if (font.type === 'asset') {
      const resp = await fetch(`assets/fonts/${encodeURIComponent(font.fileName)}`);
      const buf = await resp.arrayBuffer();
      base64Data = this.arrayBufferToBase64(buf);
    } else {
      const dataUrl = this.importedFontData.get(font.id);
      if (!dataUrl) throw new Error('Font data not found');
      base64Data = dataUrl.split(',')[1];
    }
    await Filesystem.writeFile({ path: font.fileName, data: base64Data, directory: Directory.Cache });
    const { uri } = await Filesystem.getUri({ path: font.fileName, directory: Directory.Cache });
    await Share.share({ title: font.displayName, text: `Font: ${font.displayName}`, url: uri, dialogTitle: 'Use this font' });
  }

  async importZip(file: File): Promise<number> {
    const JSZipModule = await import('jszip');
    const JSZip = (JSZipModule as any).default ?? JSZipModule;
    const zip = await JSZip.loadAsync(file);
    const allowed = /\.(otf|ttf)$/i;
    let count = 0;
    for (const [path, entry] of Object.entries(zip.files) as [string, any][]) {
      if (entry.dir || !allowed.test(path)) continue;
      const fileName = path.split('/').pop()!;
      const arrayBuffer = await entry.async('arraybuffer');
      const dataUrl = await this.arrayBufferToDataUrl(arrayBuffer, fileName);
      const id = 'imported_' + Date.now() + '_' + count;
      const displayName = fileName.replace(/\.(otf|ttf)$/i, '').replace(/[_-]/g, ' ').trim();
      const fontEntry: FontEntry = { id, cssName: toCssName(id), fileName, displayName, type: 'imported', favorite: false, categories: [] };
      this.importedFontData.set(id, dataUrl);
      await this.saveToIndexedDB(id, dataUrl);
      this.saveImportedFontMetadata(fontEntry);
      this.fontsSubject.next([...this.fontsSubject.value, fontEntry]);
      count++;
    }
    return count;
  }

  private arrayBufferToBase64(buf: ArrayBuffer): string {
    const bytes = new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  private arrayBufferToDataUrl(buf: ArrayBuffer, fileName: string): Promise<string> {
    return new Promise(resolve => {
      const ext = fileName.split('.').pop()?.toLowerCase() || 'ttf';
      const mime = ext === 'otf' ? 'font/otf' : 'font/ttf';
      const blob = new Blob([buf], { type: mime });
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  }

  private loadFavoriteIds(): Set<string> {
    try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || '[]')); } catch { return new Set(); }
  }
  private saveFavoriteIds(ids: string[]): void {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(ids));
  }
  private loadCategories(): Category[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]'); } catch { return []; }
  }
  private saveCategories(cats: Category[]): void {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  }
  private loadFontCategories(): Record<string, string[]> {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.FONT_CATEGORIES) || '{}'); } catch { return {}; }
  }
  private saveFontCategories(fonts: FontEntry[]): void {
    const m: Record<string, string[]> = {};
    fonts.forEach(f => { if (f.categories.length) m[f.id] = f.categories; });
    localStorage.setItem(STORAGE_KEYS.FONT_CATEGORIES, JSON.stringify(m));
  }
  private loadImportedFontsMetadata(): FontEntry[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.IMPORTED_FONTS) || '[]'); } catch { return []; }
  }
  private saveImportedFontMetadata(font: FontEntry): void {
    const existing = this.loadImportedFontsMetadata();
    existing.push({ ...font, favorite: false, categories: [] });
    localStorage.setItem(STORAGE_KEYS.IMPORTED_FONTS, JSON.stringify(existing));
  }
  private loadRecentlyViewed(): string[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.RECENTLY_VIEWED) || '[]'); } catch { return []; }
  }
  private openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('FindFontsDB', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('fonts');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  private async saveToIndexedDB(id: string, data: string): Promise<void> {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fonts', 'readwrite');
      tx.objectStore('fonts').put(data, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  private async getFromIndexedDB(id: string): Promise<string | null> {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fonts', 'readonly');
      const req = tx.objectStore('fonts').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
}
