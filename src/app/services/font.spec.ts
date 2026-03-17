import { TestBed } from '@angular/core/testing';

import { Font } from './font';

describe('Font', () => {
  let service: Font;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Font);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
