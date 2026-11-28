import { Component, Input } from '@angular/core';
import { PATIENT_STATUS_LABELS, PatientStatus } from '../../../core/models/patient';
@Component({
  selector: 'app-patient-status',
  template: `<span class="badge" [class]="'badge status-' + status.toLowerCase()"
    ><i aria-hidden="true"></i>{{ label }}</span
  >`,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 9px;
        border-radius: 999px;
        background: #eef3f3;
        color: #52676b;
        font-size: 10px;
        font-weight: 650;
        white-space: nowrap;
      }
      .badge i {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }
      .status-waiting {
        background: #fff4e8;
        color: #a45a11;
      }
      .status-in_progress,
      .status-in_examination {
        background: #e8f4ff;
        color: #286a9d;
      }
      .status-waiting_result {
        background: #f3edff;
        color: #7554a0;
      }
      .status-ready_for_discharge {
        background: #e8f7ee;
        color: #347b52;
      }
      .status-cancelled {
        background: #fff0ef;
        color: #a34942;
      }
    `,
  ],
})
export class PatientStatusBadge {
  @Input({ required: true }) status!: PatientStatus;
  get label() {
    return PATIENT_STATUS_LABELS[this.status];
  }
}
