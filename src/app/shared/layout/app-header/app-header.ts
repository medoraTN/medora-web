import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../../core/services/auth';

interface NavItem {
  label: string;
  path: string;
  exact?: boolean;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './app-header.html',
  styleUrl: './app-header.css',
})
export class AppHeader {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly menuOpen = signal(false);

  readonly navItems: NavItem[] = [
    { label: 'Tableau de bord', path: '/dashboard' },
    { label: 'Patients', path: '/patients', exact: true },
    { label: 'Réservations', path: '/reservations', exact: true },
    { label: 'Examens', path: '/exams', exact: true },
    { label: 'Lits', path: '/beds' },
    { label: 'Bloc', path: '/interventions' },
    { label: 'ICU', path: '/icu' },
    { label: 'Pharmacie', path: '/pharmacy', exact: true },
    { label: 'Utilisateurs', path: '/users', adminOnly: true },
  ];

  readonly visibleItems = computed(() =>
    this.navItems.filter((item) => !item.adminOnly || this.isAdmin()),
  );

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
