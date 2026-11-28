import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-search-bar',
  imports: [FormsModule],
  template: `<form class="search" (ngSubmit)="submit()">
    <label [for]="inputId">{{ label }}</label>
    <div class="control">
      <span aria-hidden="true">⌕</span
      ><input
        [id]="inputId"
        [attr.aria-label]="label"
        name="query"
        type="search"
        [(ngModel)]="value"
        [placeholder]="placeholder"
        maxlength="100"
      /><button type="submit" [disabled]="disabled">Rechercher</button>
    </div>
  </form>`,
  styles: [
    `
      :host {
        display: block;
        flex: 1;
        min-width: 220px;
      }
      .search {
        display: grid;
        gap: 7px;
        color: #687c80;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.35px;
        text-transform: uppercase;
      }
      .control {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 40px;
        padding: 0 6px 0 11px;
        border: 1px solid #e3e6e9;
        border-radius: 8px;
        background: #fbfcfc;
      }
      .control:focus-within {
        border-color: #5ac5c8;
        box-shadow: 0 0 0 3px #5ac5c82b;
      }
      .control > span {
        font-size: 20px;
      }
      .control input {
        width: 100%;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: #38565b;
        font-size: 12px;
        text-transform: none;
      }
      .control button {
        height: 30px;
        padding: 0 12px;
        border: 0;
        border-radius: 6px;
        background: #04353a;
        color: white;
        font-size: 11px;
        font-weight: 650;
        white-space: nowrap;
        cursor: pointer;
      }
      .control button:disabled {
        opacity: 0.6;
      }
      @media (max-width: 600px) {
        :host {
          min-width: 100%;
        }
      }
    `,
  ],
})
export class SearchBar {
  @Input({ alias: 'id' }) inputId = 'shared-search';
  @Input() label = 'Recherche';
  @Input() placeholder = 'Rechercher…';
  @Input() disabled = false;
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();
  @Output() search = new EventEmitter<string>();
  submit() {
    this.valueChange.emit(this.value);
    this.search.emit(this.value.trim());
  }
}
