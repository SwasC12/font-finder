import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { combineLatest, map, Subject, takeUntil } from 'rxjs';
import { Category, FontEntry, FontService } from '../../services/font.service';

export interface CategoryWithFonts extends Category {
  fonts: FontEntry[];
}

@Component({
  selector: 'app-categories',
  templateUrl: './categories.page.html',
  styleUrls: ['./categories.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage implements OnInit, OnDestroy {
  categoriesWithFonts: CategoryWithFonts[] = [];
  expandedCat: string | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    private fontService: FontService,
    private alertCtrl: AlertController,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    combineLatest([
      this.fontService.categories$,
      this.fontService.fonts$,
    ]).pipe(
      map(([cats, fonts]) =>
        cats.map(cat => ({
          ...cat,
          fonts: fonts.filter(f => f.categories.includes(cat.id)),
        }))
      ),
      takeUntil(this.destroy$),
    ).subscribe(data => {
      this.categoriesWithFonts = data;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByCatId(_: number, cat: CategoryWithFonts) { return cat.id; }
  trackByFontId(_: number, font: FontEntry) { return font.id; }

  toggleExpand(catId: string) {
    this.expandedCat = this.expandedCat === catId ? null : catId;
  }

  async addCategory() {
    const alert = await this.alertCtrl.create({
      header: 'New Category',
      inputs: [{ name: 'name', type: 'text', placeholder: 'Category name' }],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Add',
          handler: data => {
            const name = data.name?.trim();
            if (name) this.fontService.addCategory(name);
          }
        }
      ]
    });
    await alert.present();
  }

  async deleteCategory(cat: Category) {
    const alert = await this.alertCtrl.create({
      header: 'Delete category?',
      message: `"${cat.name}" will be removed from all fonts.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => this.fontService.deleteCategory(cat.id) }
      ]
    });
    await alert.present();
  }

  openFont(font: FontEntry) {
    this.router.navigate(['/font-detail', font.id]);
  }
}
