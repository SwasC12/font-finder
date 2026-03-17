import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { FontDetailPage } from './font-detail.page';

const routes: Routes = [
  {
    path: '',
    component: FontDetailPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FontDetailPageRoutingModule {}
