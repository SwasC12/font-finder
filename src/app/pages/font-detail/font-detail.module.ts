import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { FontDetailPageRoutingModule } from './font-detail-routing.module';

import { FontDetailPage } from './font-detail.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    FontDetailPageRoutingModule
  ],
  declarations: [FontDetailPage]
})
export class FontDetailPageModule {}
