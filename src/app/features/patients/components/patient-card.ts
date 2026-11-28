import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Patient } from '../../../core/models/patient';
import { PatientStatusBadge } from './patient-status';
import { PhonePipe } from '../../../shared/pipes/phone.pipe';
@Component({
  selector: 'app-patient-card',
  imports: [RouterLink, PatientStatusBadge, PhonePipe],
  template: `<a
    class="card"
    [routerLink]="['/patients', patient.id]"
    [attr.aria-label]="'Ouvrir le dossier de ' + patient.firstName + ' ' + patient.lastName"
    ><span class="avatar">{{ patient.firstName.charAt(0) }}{{ patient.lastName.charAt(0) }}</span
    ><span class="info"
      ><strong>{{ patient.firstName }} {{ patient.lastName }}</strong
      ><small>{{ patient.recordNumber }} · {{ patient.phone | phone }}</small></span
    ><app-patient-status [status]="patient.status"
  /></a>`,
  styles: [
    `
      .card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 13px 15px;
        border: 1px solid #edf0f1;
        border-radius: 10px;
        background: #fff;
        color: #173e43;
        text-decoration: none;
      }
      .avatar {
        display: grid;
        width: 38px;
        height: 38px;
        place-items: center;
        border-radius: 12px;
        background: #e5f6f6;
        color: #087277;
        font-size: 12px;
        font-weight: 750;
      }
      .info {
        display: grid;
        flex: 1;
        gap: 4px;
      }
      .info strong {
        font-size: 13px;
      }
      .info small {
        color: #77898d;
        font-size: 11px;
      }
    `,
  ],
})
export class PatientCard {
  @Input({ required: true }) patient!: Patient;
}
