import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../../core/services/auth';
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: ` <header class="site-header">
    <a class="brand" routerLink="/patients"><span class="brand-mark">M</span><span>medora</span></a>
    @if (isAuthenticated()) {
      <nav aria-label="Navigation principale">
        <a routerLink="/dashboard" routerLinkActive="active">Tableau de bord</a
        ><a routerLink="/patients" routerLinkActive="active">Patients</a
        ><a routerLink="/reservations" routerLinkActive="active">Réservations</a>
        @if (isAdmin()) {
          <a routerLink="/users" routerLinkActive="active">Utilisateurs</a>
        }
      </nav>
      <div class="account">
        <span>Bonjour, {{ user()?.firstName }}</span
        ><button type="button" (click)="logout()">Déconnexion</button>
      </div>
    }
  </header>`,
  styles: [
    `
      :host {
        display: block;
        height: 72px;
      }
      .site-header {
        position: fixed;
        z-index: 20;
        inset: 0 0 auto;
        height: 72px;
        display: flex;
        align-items: center;
        gap: 40px;
        padding: 0 max(24px, calc((100% - 1180px) / 2));
        border-bottom: 1px solid #e5ecec;
        background: #fff;
        box-shadow: 0 3px 16px #04353a0b;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #04353a;
        font-size: 21px;
        font-weight: 750;
        text-decoration: none;
      }
      .brand-mark {
        display: grid;
        width: 34px;
        height: 34px;
        place-items: center;
        border-radius: 11px;
        background: #5ac5c8;
      }
      nav {
        display: flex;
        align-self: stretch;
        gap: 24px;
      }
      nav a {
        display: grid;
        align-items: center;
        border-bottom: 2px solid transparent;
        color: #63767b;
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        white-space: nowrap;
      }
      nav a:hover,
      nav a.active {
        border-color: #5ac5c8;
        color: #087277;
      }
      .account {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-left: auto;
        color: #63767b;
        font-size: 12px;
        white-space: nowrap;
      }
      .account button {
        border: 0;
        background: none;
        color: #087277;
        font-weight: 700;
        cursor: pointer;
      }
      @media (max-width: 760px) {
        :host {
          height: 106px;
        }
        .site-header {
          height: 106px;
          flex-wrap: wrap;
          gap: 0 18px;
          padding: 8px 16px;
        }
        .brand {
          font-size: 18px;
        }
        .brand-mark {
          width: 30px;
          height: 30px;
        }
        nav {
          order: 3;
          width: 100%;
          height: 38px;
          gap: 20px;
          overflow: auto;
        }
        .account {
          margin-left: auto;
        }
        .account span {
          display: none;
        }
        nav a {
          font-size: 11px;
        }
      }
    `,
  ],
})
export class AppHeader {
  private auth = inject(Auth);
  private router = inject(Router);
  readonly user = this.auth.user;
  readonly isAuthenticated = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  logout() {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
