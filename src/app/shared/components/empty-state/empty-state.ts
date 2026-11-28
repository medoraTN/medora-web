import { Component, Input } from '@angular/core';
@Component({
  selector: 'app-empty-state',
  template: `<div class="empty" role="status">
    <span aria-hidden="true">{{ icon }}</span>
    <h2>{{ title }}</h2>
    <p>{{ message }}</p>
    <ng-content />
  </div>`,
  styles: [
    `
      .empty {
        display: grid;
        justify-items: center;
        gap: 10px;
        padding: 54px 24px;
        text-align: center;
        color: #718286;
      }
      .empty > span {
        display: grid;
        width: 46px;
        height: 46px;
        place-items: center;
        border-radius: 15px;
        background: #e5f6f6;
        color: #087277;
        font-size: 23px;
      }
      .empty h2 {
        margin: 0;
        color: #173e43;
        font-size: 18px;
      }
      .empty p {
        max-width: 380px;
        margin: 0;
        line-height: 1.55;
        font-size: 12px;
      }
    `,
  ],
})
export class EmptyState {
  @Input() title = 'Aucun résultat';
  @Input() message = 'Aucun élément ne correspond à votre recherche.';
  @Input() icon = '⌕';
}
