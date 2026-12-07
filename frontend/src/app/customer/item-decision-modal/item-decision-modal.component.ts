import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { SessionStateService } from '../../core/services/session-state.service';

@Component({
  selector: 'app-item-decision-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="decision-backdrop">
      <div class="decision-card animate-fade-in">
        <div class="warning-header">
          <span class="warning-icon">⚠️</span>
          <h3>Kitchen Notice: Item Unavailable</h3>
        </div>

        <div class="decision-body">
          <p class="notice-text">
            The kitchen reported that <strong>{{ itemData.item.productName }}</strong> in your order is currently out of stock.
          </p>

          @if (itemData.item.unavailabilityReason) {
            <div class="reason-box">
              <span class="reason-label">Kitchen note:</span>
              <span>"{{ itemData.item.unavailabilityReason }}"</span>
            </div>
          }

          @if (itemData.item.replacementOffer) {
            <div class="replacement-box">
              <div class="replacement-tag">Chef Suggested Alternative</div>
              <div class="rep-dish">
                <strong>{{ itemData.item.replacementOffer.productName }}</strong>
                <span class="rep-price">{{ itemData.item.replacementOffer.unitPrice }} EGP</span>
              </div>
            </div>
          }
        </div>

        <div class="decision-actions">
          <button class="btn-remove-item" [disabled]="isProcessing()" (click)="decide('REMOVE')">
            ✕ Remove Item from Order
          </button>

          @if (itemData.item.replacementOffer) {
            <button class="btn-accept-rep" [disabled]="isProcessing()" (click)="decide('REPLACE')">
              ✓ Accept Alternative ({{ itemData.item.replacementOffer.productName }})
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .decision-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(5px);
      z-index: 200;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .decision-card {
      background: white;
      border-radius: var(--radius-lg);
      max-width: 460px;
      width: 100%;
      overflow: hidden;
      box-shadow: var(--shadow-xl);
      border: 2px solid #f59e0b;
    }

    .warning-header {
      background: #fef3c7;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      color: #92400e;
    }

    .warning-icon {
      font-size: 1.5rem;
    }

    .warning-header h3 {
      font-size: 1.05rem;
      font-weight: 800;
    }

    .decision-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .notice-text {
      font-size: 0.95rem;
      color: var(--text-primary);
      line-height: 1.45;
    }

    .reason-box {
      background: var(--bg-subtle);
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 0.85rem;
      font-style: italic;
      color: var(--text-secondary);
      border-left: 3px solid #f59e0b;
    }

    .reason-label {
      font-weight: 700;
      font-style: normal;
      margin-right: 6px;
    }

    .replacement-box {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: var(--radius-md);
      padding: 12px 14px;
    }

    .replacement-tag {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      color: #059669;
      margin-bottom: 4px;
    }

    .rep-dish {
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #064e3b;
    }

    .rep-price {
      font-weight: 700;
      font-size: 0.95rem;
    }

    .decision-actions {
      border-top: 1px solid var(--border-subtle);
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #fafafa;
    }

    .btn-remove-item {
      background: #fee2e2;
      color: #b91c1c;
      padding: 12px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.9rem;
      text-align: center;
    }

    .btn-remove-item:hover {
      background: #fecaca;
    }

    .btn-accept-rep {
      background: #10b981;
      color: white;
      padding: 12px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.9rem;
      text-align: center;
    }

    .btn-accept-rep:hover {
      background: #059669;
    }
  `]
})
export class ItemDecisionModalComponent {
  @Input({ required: true }) itemData!: { orderId: string; item: any };
  @Output() resolved = new EventEmitter<void>();

  private api = inject(ApiService);
  private sessionState = inject(SessionStateService);
  isProcessing = signal<boolean>(false);

  decide(action: 'REMOVE' | 'REPLACE') {
    this.isProcessing.set(true);
    this.api
      .respondToItemDecision(
        this.itemData.orderId,
        this.itemData.item.itemId,
        action,
        action === 'REPLACE' ? { productId: this.itemData.item.replacementOffer?.productId } : null
      )
      .subscribe({
        next: () => {
          this.isProcessing.set(false);
          this.sessionState.pendingUnavailableItem.set(null);
          this.resolved.emit();
        },
        error: (err) => {
          this.isProcessing.set(false);
          alert(err.error?.message || 'Failed to apply decision');
        }
      });
  }
}
