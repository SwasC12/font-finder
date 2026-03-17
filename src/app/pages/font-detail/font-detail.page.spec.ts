import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FontDetailPage } from './font-detail.page';

describe('FontDetailPage', () => {
  let component: FontDetailPage;
  let fixture: ComponentFixture<FontDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FontDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
