import { CatByIdPipe } from './cat-by-id-pipe';

describe('CatByIdPipe', () => {
  it('create an instance', () => {
    const pipe = new CatByIdPipe();
    expect(pipe).toBeTruthy();
  });
});
