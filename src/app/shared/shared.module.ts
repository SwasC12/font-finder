import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatByIdPipe } from './pipes/cat-by-id-pipe';

@NgModule({
  declarations: [CatByIdPipe],
  imports: [CommonModule],
  exports: [CatByIdPipe],
})
export class SharedModule {}
