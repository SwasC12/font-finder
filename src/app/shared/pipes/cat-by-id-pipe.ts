import { Pipe, PipeTransform } from '@angular/core';
import { Category } from '../../services/font.service';

@Pipe({ name: 'catById', standalone: false })
export class CatByIdPipe implements PipeTransform {
  transform(categories: Category[] | null, id: string): Category | undefined {
    return (categories ?? []).find(c => c.id === id);
  }
}
