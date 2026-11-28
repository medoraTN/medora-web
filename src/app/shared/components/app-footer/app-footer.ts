import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `<footer>
    <div class="footer-inner">
      <a class="brand" routerLink="/patients"><span class="brand-mark">M</span><span>medora</span></a>
      <span class="tagline">Coordonner les soins avec serenite.</span>
      <span class="copyright">&copy; Medora</span>
    </div>
  </footer>`,
  styles: [
    `
      :host { display: block; }
      footer {
        padding: 20px 24px;
        border-top: 1px solid #e5ecec;
        background: #fff;
        color: #718286;
        font-size: 11px;
      }
      .footer-inner {
        display: flex;
        width: min(1180px, 100%);
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin: 0 auto;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #04353a;
        font-size: 15px;
        font-weight: 750;
        text-decoration: none;
      }
      .brand-mark {
        display: grid;
        width: 27px;
        height: 27px;
        place-items: center;
        border-radius: 9px;
        background: #5ac5c8;
      }
      @media (max-width: 600px) {
        .footer-inner { flex-direction: column; gap: 6px; }
      }
    `,
  ],
})
export class AppFooter {}
