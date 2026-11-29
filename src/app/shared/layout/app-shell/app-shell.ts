import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppFooter } from '../app-footer/app-footer';
import { AppHeader } from '../app-header/app-header';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, AppHeader, AppFooter],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {}
