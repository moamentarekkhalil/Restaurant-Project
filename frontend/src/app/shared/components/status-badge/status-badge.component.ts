import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderStatus } from '../../../core/models/order.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="badgeClass">
      <span class="status-dot"></span>
      {{ labelText }}
    </span>
  `,
  styles: [`
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background-color: currentColor;
    }

    .status-submitted {
      background-color: var(--status-submitted-bg);
      color: var(--status-submitted);
    }

    .status-accepted {
      background-color: var(--status-accepted-bg);
      color: var(--status-accepted);
    }

    .status-in-progress {
      background-color: var(--status-in-progress-bg);
      color: var(--status-in-progress);
    }

    .status-ready {
      background-color: var(--status-ready-bg);
      color: var(--status-ready);
    }

    .status-cancelled {
      background-color: var(--status-cancelled-bg);
      color: var(--status-cancelled);
    }

    .status-active {
      background-color: #ecfdf5;
      color: #059669;
    }

    .status-completed {
      background-color: #f1f5f9;
      color: #64748b;
    }
  `]
})
export class StatusBadgeComponent {
  @Input() status!: OrderStatus | string;

  get badgeClass(): string {
    const s = (this.status || '').toLowerCase().replace(/_/g, '-');
    return `status-${s}`;
  }

  get labelText(): string {
    return (this.status || '').replace(/_/g, ' ');
  }
}
