import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ActionSheetController, ToastController } from '@ionic/angular';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, Subject, takeUntil } from 'rxjs';
import { Category, FontEntry, FontService, SortMode } from '../../services/font.service';

@Component({
  selector: 'app-fonts',
  templateUrl: './fonts.page.html',
  styleUrls: ['./fonts.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FontsPage implements OnInit, OnDestroy {
  private search$ = new BehaviorSubject('');
  private category$ = new BehaviorSubject('');
  private sortMode$ = new BehaviorSubject<SortMode>('name-asc');
  private destroy$ = new Subject<void>();

  filteredFonts: FontEntry[] = [];
  recentFonts: FontEntry[] = [];
  categories: Category[] = [];
  catColorMap = new Map<string, string>();
  isGridView = false;
  importing = false;

  readonly sortLabels: Record<SortMode, string> = {
    'name-asc': 'A → Z',
    'name-desc': 'Z → A',
    'fav-first': 'Favourites first',
    'type': 'By type',
  };

  constructor(
    private fontService: FontService,
    private router: Router,
    private actionSheetCtrl: ActionSheetController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.fontService.categories$.pipe(takeUntil(this.destroy$)).subscribe(cats => {
      this.categories = cats;
      this.catColorMap = new Map(cats.map(c => [c.id, c.color]));
      this.cdr.markForCheck();
    });

    combineLatest([
      this.fontService.fonts$,
      this.fontService.recentlyViewed$,
    ]).pipe(takeUntil(this.destroy$)).subscribe(([fonts, recentIds]) => {
      this.recentFonts = recentIds.map(id => fonts.find(f => f.id === id)!).filter(Boolean);
      this.cdr.markForCheck();
    });

    combineLatest([
      this.fontService.fonts$,
      this.search$.pipe(distinctUntilChanged()),
      this.category$.pipe(distinctUntilChanged()),
      this.sortMode$.pipe(distinctUntilChanged()),
    ]).pipe(
      map(([fonts, search, cat, sort]) => {
        let result = fonts;
        if (search.trim()) {
          const term = search.toLowerCase();
          result = result.filter(f => f.displayName.toLowerCase().includes(term));
        }
        if (cat) result = result.filter(f => f.categories.includes(cat));
        return this.fontService.applySortMode(result, sort);
      }),
      takeUntil(this.destroy$),
    ).subscribe(fonts => {
      this.filteredFonts = fonts;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get searchTerm() { return this.search$.value; }
  set searchTerm(v: string) { this.search$.next(v); }
  get selectedCategory() { return this.category$.value; }
  set selectedCategory(v: string) { this.category$.next(v); }
  get sortMode() { return this.sortMode$.value; }

  trackByFontId(_: number, font: FontEntry) { return font.id; }
  trackByCatId(_: number, cat: Category) { return cat.id; }
  trackByStringId(_: number, id: string) { return id; }

  toggleView() {
    this.isGridView = !this.isGridView;
    if (this.isGridView) {
      this.fontService.preloadAllFonts();
    }
    this.cdr.markForCheck();
  }

  async showSortOptions() {
    const sheet = await this.actionSheetCtrl.create({
      header: 'Sort fonts',
      buttons: [
        { text: 'A → Z', icon: 'text-outline', handler: () => this.sortMode$.next('name-asc') },
        { text: 'Z → A', icon: 'text-outline', handler: () => this.sortMode$.next('name-desc') },
        { text: 'Favourites first', icon: 'heart-outline', handler: () => this.sortMode$.next('fav-first') },
        { text: 'By type (OTF/TTF)', icon: 'layers-outline', handler: () => this.sortMode$.next('type') },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  openFont(font: FontEntry) {
    this.router.navigate(['/font-detail', font.id]);
  }

  toggleFavorite(event: Event, font: FontEntry) {
    event.stopPropagation();
    this.fontService.toggleFavorite(font.id);
  }

  async importFonts() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip';
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      if (!files.length) return;
      this.importing = true;
      this.cdr.markForCheck();
      let total = 0;
      for (const file of files) {
        try { total += await this.fontService.importZip(file); }
        catch (e) { console.error('Import error', file.name, e); }
      }
      this.importing = false;
      this.cdr.markForCheck();
      const toast = await this.toastCtrl.create({
        message: `Imported ${total} font${total !== 1 ? 's' : ''}`,
        duration: 2500, color: 'success', position: 'bottom',
      });
      toast.present();
    };
    input.click();
  }
}
