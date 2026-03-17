import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'fonts',
    pathMatch: 'full'
  },
  {
    path: 'fonts',
    loadChildren: () => import('./pages/fonts/fonts.module').then(m => m.FontsPageModule)
  },
  {
    path: 'font-detail/:id',
    loadChildren: () => import('./pages/font-detail/font-detail.module').then(m => m.FontDetailPageModule)
  },
  {
    path: 'favorites',
    loadChildren: () => import('./pages/favorites/favorites.module').then(m => m.FavoritesPageModule)
  },
  {
    path: 'categories',
    loadChildren: () => import('./pages/categories/categories.module').then(m => m.CategoriesPageModule)
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
