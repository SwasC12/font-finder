import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertController, NavController, ToastController } from '@ionic/angular';
import { Subject, takeUntil } from 'rxjs';
import { Category, FontEntry, FontService } from '../../services/font.service';

@Component({
  selector: 'app-font-detail',
  templateUrl: './font-detail.page.html',
  styleUrls: ['./font-detail.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FontDetailPage implements OnInit, OnDestroy {
  font!: FontEntry;
  categories: Category[] = [];
  fontLoaded = false;
  sampleText = 'This is font';
  fontSize = 48;
  previewDark = true;
  sharing = false;
  private destroy$ = new Subject<void>();

  readonly specimen = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    digits: '0123456789',
    symbols: '!?@#$%&*().,;:\'"—–/\\',
  };

  constructor(
    private route: ActivatedRoute,
    private navCtrl: NavController,
    private fontService: FontService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    const found = this.fontService.getFontById(id);
    if (!found) { this.navCtrl.back(); return; }
    this.font = found;
    this.fontService.recordView(id);

    this.fontService.categories$.pipe(takeUntil(this.destroy$)).subscribe(cats => {
      this.categories = cats;
      this.cdr.markForCheck();
    });

    this.fontService.fonts$.pipe(takeUntil(this.destroy$)).subscribe(fonts => {
      const updated = fonts.find(f => f.id === id);
      if (updated) { this.font = updated; this.cdr.markForCheck(); }
    });

    this.loadFont();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadFont() {
    await this.fontService.loadFontFace(this.font);
    this.fontLoaded = true;
    this.cdr.markForCheck();
  }

  trackByCatId(_: number, cat: Category) { return cat.id; }

  toggleFavorite() { this.fontService.toggleFavorite(this.font.id); }
  toggleCategory(catId: string) { this.fontService.toggleFontCategory(this.font.id, catId); }
  hasCategory(catId: string): boolean { return this.font?.categories?.includes(catId) ?? false; }
  togglePreviewTheme() { this.previewDark = !this.previewDark; this.cdr.markForCheck(); }

  async shareFont() {
    this.sharing = true;
    this.cdr.markForCheck();
    try {
      await this.fontService.shareFont(this.font);
    } catch (e: any) {
      if (e?.message !== 'Share canceled') {
        const toast = await this.toastCtrl.create({ message: 'Could not share font', duration: 2000, color: 'danger' });
        toast.present();
      }
    } finally {
      this.sharing = false;
      this.cdr.markForCheck();
    }
  }

  async deleteFont() {
    const alert = await this.alertCtrl.create({
      header: 'Delete font?',
      message: `"${this.font.displayName}" will be removed from the app.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete', role: 'destructive', handler: async () => {
            await this.fontService.deleteImportedFont(this.font.id);
            this.navCtrl.back();
          }
        }
      ]
    });
    await alert.present();
  }

  goBack() { this.navCtrl.back(); }
}
