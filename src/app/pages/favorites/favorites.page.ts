import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { map, Subject, takeUntil } from 'rxjs';
import { FontEntry, FontService } from '../../services/font.service';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.page.html',
  styleUrls: ['./favorites.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesPage implements OnInit, OnDestroy {
  favorites: FontEntry[] = [];
  private destroy$ = new Subject<void>();

  constructor(
    private fontService: FontService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.fontService.fonts$.pipe(
      map(fonts => fonts.filter(f => f.favorite)),
      takeUntil(this.destroy$),
    ).subscribe(favs => {
      this.favorites = favs;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByFontId(_: number, font: FontEntry) { return font.id; }

  openFont(font: FontEntry) {
    this.router.navigate(['/font-detail', font.id]);
  }

  toggleFavorite(event: Event, font: FontEntry) {
    event.stopPropagation();
    this.fontService.toggleFavorite(font.id);
  }
}
