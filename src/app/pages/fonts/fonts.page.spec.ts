import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FontsPage } from './fonts.page';

describe('FontsPage', () => {
  let component: FontsPage;
  let fixture: ComponentFixture<FontsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(FontsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
