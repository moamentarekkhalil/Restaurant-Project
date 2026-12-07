import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import * as QRCode from 'qrcode';

export interface TableQrCard {
  tableNumber: number;
  qrToken: string;
  url: string;
  qrDataUrl: string;
}

@Component({
  selector: 'app-table-qr-generator',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="qr-admin-container" style="margin-top:100px">
      <!-- Top Bar: Settings & Print Actions (Hidden in Print) -->
      <div class="no-print controls-card">
        <div class="controls-header">
          <div>
            <h1>Table QR Code Cards (4 Tables)</h1>
            <p class="subtitle">
              Generated QR codes for your 4 restaurant tables. Print these table stands or scan directly with a smartphone camera.
            </p>
          </div>
          <div class="action-buttons">
            <button class="btn-print-all" (click)="printCards()">
               Print All 4 Table Stands
            </button>
            <a routerLink="/staff" class="btn-back">
              ← Staff Portal
            </a>
          </div>
        </div>

        <div class="host-config-row">
          <label class="config-label">
            <strong>Target Base URL / Network IP:</strong>
            <span class="hint">(Change this to your local Wi-Fi IP e.g. <code>http://192.168.1.X:4200</code> so mobile phones on the restaurant Wi-Fi can scan & open)</span>
          </label>
          <div class="input-with-button">
            <input
              type="text"
              class="host-input"
              [(ngModel)]="baseUrl"
              (ngModelChange)="regenerateAllQrs()"
              placeholder="http://localhost:4200"
            />
            <button class="btn-reset" (click)="resetToCurrentOrigin()">
              Use Current Origin ({{ currentOrigin }})
            </button>
          </div>
        </div>
      </div>

      <!-- Printable Table QR Cards Grid -->
      <div class="printable-cards-grid" id="printable-area">
        @for (card of tableCards(); track card.tableNumber) {
          <div class="table-tent-card">
            <div class="card-inner">
              <!-- Restaurant Header -->
              <div class="brand-section">
                <img src="/robobite-logo.jpg" alt="RoboBite" class="brand-logo" />
                <h2 class="brand-name">RoboBite</h2>
                <div class="brand-tagline">Good Food - Smart Service</div>
              </div>

              <!-- Table Number -->
              <div class="table-number-box">
                <span class="table-prefix">TABLE</span>
                <span class="table-num">{{ card.tableNumber }}</span>
              </div>

              <!-- Actual QR Code Image -->
              <div class="qr-frame">
                @if (card.qrDataUrl) {
                  <img [src]="card.qrDataUrl" [alt]="'QR Code Table ' + card.tableNumber" class="qr-image" />
                } @else {
                  <div class="qr-loading">Generating...</div>
                }
              </div>

              <!-- Scan Instructions (Bilingual: Arabic & English) -->
              <div class="instructions-box">
                <div class="instruction-en">Scan with phone camera to view menu & order</div>
              </div>

              <!-- QR Token / Direct URL info -->
              <div class="card-footer-info">
                <span class="url-text">{{ card.url }}</span>
              </div>

              <!-- Card Action (Hidden in print) -->
              <div class="card-actions no-print">
                <a [href]="card.url" target="_blank" class="btn-test">
                  🚀 Test Open Table {{ card.tableNumber }}
                </a>
                <button class="btn-download" (click)="downloadQr(card)">
                  💾 Download Image
                </button>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .qr-admin-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 24px 16px 80px;
    }

    .controls-card {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 24px;
      margin-bottom: 30px;
      box-shadow: var(--shadow-sm);
    }

    .controls-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 16px;
    }

    .controls-header h1 {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--text-primary);
    }

    .subtitle {
      font-size: 0.92rem;
      color: var(--text-secondary);
      margin-top: 4px;
    }

    .action-buttons {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .btn-print-all {
      background: var(--primary);
      color: white;
      padding: 12px 20px;
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 0.95rem;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .btn-print-all:hover {
      background: var(--primary-hover);
    }

    .btn-back {
      background: var(--bg-subtle);
      color: var(--text-primary);
      padding: 12px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      text-decoration: none;
      font-size: 0.9rem;
      border: 1px solid var(--border-subtle);
    }

    .host-config-row {
      background: #f8fafc;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .config-label {
      font-size: 0.88rem;
      color: var(--text-primary);
    }

    .hint {
      display: block;
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .hint code {
      background: #e2e8f0;
      padding: 2px 6px;
      border-radius: 4px;
      color: #0f172a;
    }

    .input-with-button {
      display: flex;
      gap: 10px;
    }

    .host-input {
      flex: 1;
      padding: 10px 14px;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      font-family: var(--font-mono);
      font-size: 0.95rem;
      font-weight: 600;
    }

    .btn-reset {
      background: white;
      border: 1px solid var(--border-subtle);
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    /* Table Cards Grid */
    .printable-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 24px;
    }

    /* Individual Acrylic Stand / Table Tent Style */
    .table-tent-card {
      background: white;
      border: 2px solid #e2e8f0;
      border-radius: 18px;
      padding: 24px 20px;
      text-align: center;
      box-shadow: var(--shadow-md);
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .table-tent-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-xl);
      border-color: var(--primary);
    }

    .card-inner {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .brand-section {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .brand-logo {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      object-fit: cover;
      display: block;
      margin: 0 auto 6px;
      border: 2px solid #f59e0b;
    }

    .brand-emoji {
      font-size: 2rem;
    }

    .brand-name {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: var(--primary);
      line-height: 1.1;
    }

    .brand-tagline {
      font-size: 0.72rem;
      text-transform: uppercase;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.08em;
    }

    .table-number-box {
      background: #0f172a;
      color: white;
      padding: 6px 20px;
      border-radius: var(--radius-full);
      display: flex;
      align-items: baseline;
      gap: 8px;
      box-shadow: 0 4px 10px rgba(15, 23, 42, 0.25);
    }

    .table-prefix {
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #94a3b8;
    }

    .table-num {
      font-size: 1.7rem;
      font-weight: 900;
      color: #ffffff;
      line-height: 1;
    }

    .qr-frame {
      background: white;
      padding: 12px;
      border: 2px solid #0f172a;
      border-radius: 14px;
      margin: 6px 0;
      box-shadow: var(--shadow-sm);
    }

    .qr-image {
      width: 180px;
      height: 180px;
      display: block;
    }

    .instructions-box {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .instruction-ar {
      font-size: 0.95rem;
      font-weight: 800;
      color: #0f172a;
      direction: rtl;
    }

    .instruction-en {
      font-size: 0.75rem;
      color: #64748b;
      font-weight: 600;
    }

    .card-footer-info {
      font-size: 0.68rem;
      font-family: var(--font-mono);
      color: #94a3b8;
      word-break: break-all;
      margin-top: 4px;
    }

    .card-actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
      margin-top: 10px;
      border-top: 1px dashed var(--border-subtle);
      padding-top: 12px;
    }

    .btn-test {
      background: var(--bg-subtle);
      color: var(--primary);
      padding: 8px 12px;
      border-radius: var(--radius-md);
      font-size: 0.82rem;
      font-weight: 700;
      text-decoration: none;
      border: 1px solid var(--border-subtle);
      display: block;
    }

    .btn-download {
      background: white;
      color: var(--text-secondary);
      padding: 6px 12px;
      border-radius: var(--radius-md);
      font-size: 0.78rem;
      font-weight: 600;
      border: 1px solid var(--border-subtle);
    }

    /* Print Styles */
    @media print {
      .no-print, header, nav, .app-header {
        display: none !important;
      }
      .qr-admin-container {
        padding: 0;
        margin: 0;
        max-width: 100%;
      }
      .printable-cards-grid {
        grid-template-columns: 1fr 1fr;
        gap: 15mm;
        page-break-inside: avoid;
      }
      .table-tent-card {
        border: 2px solid #000;
        page-break-inside: avoid;
        box-shadow: none !important;
        padding: 15mm 10mm;
      }
      .table-number-box {
        background: #000 !important;
        color: #fff !important;
      }
      .qr-image {
        width: 45mm;
        height: 45mm;
      }
    }
  `]
})
export class TableQrGeneratorComponent implements OnInit {
  currentOrigin = '';
  baseUrl = '';
  tableCards = signal<TableQrCard[]>([]);

  readonly tablesConfig = [
    { tableNumber: 1, qrToken: 'tbl-token-table-1' },
    { tableNumber: 2, qrToken: 'tbl-token-table-2' },
    { tableNumber: 3, qrToken: 'tbl-token-table-3' },
    { tableNumber: 4, qrToken: 'tbl-token-table-4' }
  ];

  ngOnInit() {
    this.currentOrigin = window.location.origin;
    this.baseUrl = this.currentOrigin;
    this.regenerateAllQrs();
  }

  resetToCurrentOrigin() {
    this.baseUrl = this.currentOrigin;
    this.regenerateAllQrs();
  }

  async regenerateAllQrs() {
    const base = (this.baseUrl || this.currentOrigin).replace(/\/+$/, '');
    const cards: TableQrCard[] = [];

    for (const t of this.tablesConfig) {
      const url = `${base}/table/${t.qrToken}`;
      try {
        const qrDataUrl = await QRCode.toDataURL(url, {
          width: 320,
          margin: 1,
          color: {
            dark: '#0f172a',
            light: '#ffffff'
          },
          errorCorrectionLevel: 'H'
        });

        cards.push({
          tableNumber: t.tableNumber,
          qrToken: t.qrToken,
          url,
          qrDataUrl
        });
      } catch (err) {
        console.error('Error generating QR:', err);
      }
    }

    this.tableCards.set(cards);
  }

  printCards() {
    window.print();
  }

  downloadQr(card: TableQrCard) {
    const link = document.createElement('a');
    link.download = `table-${card.tableNumber}-qr.png`;
    link.href = card.qrDataUrl;
    link.click();
  }
}
