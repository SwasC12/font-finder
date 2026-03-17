import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { FontsPageRoutingModule } from './fonts-routing.module';
import { FontsPage } from './fonts.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, FontsPageRoutingModule],
  declarations: [FontsPage]
})
export class FontsPageModule {}
