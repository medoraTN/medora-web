import { Component, EventEmitter, Input, Output } from '@angular/core';
@Component({
  selector: 'app-confirm-dialog',
  template: `@if (open) {
    <div class="backdrop" role="presentation" (click)="cancel.emit()">
      <section
        role="alertdialog"
        aria-modal="true"
        [attr.aria-labelledby]="id + '-title'"
        (click)="$event.stopPropagation()"
      >
        <h2 [id]="id + '-title'">{{ title }}</h2>
        <p>{{ message }}</p>
        <div>
          <button type="button" class="secondary" (click)="cancel.emit()">{{ cancelLabel }}</button
          ><button type="button" class="danger" (click)="confirm.emit()">{{ confirmLabel }}</button>
        </div>
      </section>
    </div>
  }`,
  styles: [
    `
      .backdrop {
        position: fixed;
        z-index: 40;
        inset: 0;
        display: grid;
        place-items: center;
        padding: 20px;
        background: #092e32a3;
      }
      section {
        width: min(420px, 100%);
        padding: 24px;
        border-radius: 14px;
        background: #fff;
        box-shadow: 0 20px 60px #001e2040;
      }
      h2 {
        margin: 0 0 10px;
        color: #173e43;
        font-size: 19px;
      }
      p {
        color: #62767b;
        font-size: 13px;
        line-height: 1.5;
      }
      section div {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }
      .secondary,
      .danger {
        min-height: 38px;
        padding: 0 14px;
        border: 0;
        border-radius: 7px;
        font-weight: 650;
        cursor: pointer;
      }
      .secondary {
        background: #edf2f2;
        color: #38565b;
      }
      .danger {
        background: #a83d37;
        color: #fff;
      }
    `,
  ],
})
export class ConfirmDialog {
  @Input() open = false;
  @Input() id = 'confirm';
  @Input() title = 'Confirmer cette action';
  @Input() message = 'Cette action ne peut pas être annulée.';
  @Input() cancelLabel = 'Annuler';
  @Input() confirmLabel = 'Confirmer';
  @Output() cancel = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();
}
