import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { map } from 'rxjs';
import { FontService } from './services/font.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements OnInit {
  favCount = 0;

  constructor(private fontService: FontService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.fontService.fonts$.pipe(
      map(fonts => fonts.filter(f => f.favorite).length)
    ).subscribe(count => {
      this.favCount = count;
      this.cdr.markForCheck();
    });
  }
}
