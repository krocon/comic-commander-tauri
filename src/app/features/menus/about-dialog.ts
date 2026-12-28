import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AboutApi } from '../../core/about/about-api';
import { AppInfo } from '../../core/about/about.models';
import { DialogService } from '../../shared/dialog/dialog.service';
import { Modal } from '../../shared/dialog/modal';
import { MENUS_TEXTS } from './menus-texts';

/** Rust's `std::env::consts::OS` as the systems call themselves. */
const OS_NAMES: Readonly<Record<string, string>> = {
  macos: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
};

/** About (design 008 E10): logo (public/logo.svg = docs/logo-5farbig.svg), name, version, platform, licence, source. */
@Component({
  selector: 'app-about-dialog',
  imports: [Modal],
  template: `
    <app-modal [heading]="t.aboutTitle" width="34rem" (closed)="dialogs.close()">
      <div class="head">
        <img class="logo" src="logo.svg" alt="" width="88" height="88" />
        <div class="product">
          <p class="app-name">{{ info()?.name ?? name }}</p>
          <p class="version">{{ t.version }} {{ info()?.version ?? '–' }}</p>
          <p class="intro">{{ t.aboutText }}</p>
        </div>
      </div>
      <dl>
        <div>
          <dt>{{ t.platform }}</dt>
          <dd>{{ platform() }}</dd>
        </div>
        <div>
          <dt>{{ t.license }}</dt>
          <dd>{{ t.licenseText }}</dd>
        </div>
        <div>
          <dt>{{ t.components }}</dt>
          <dd>{{ t.componentsText }}</dd>
        </div>
        <div>
          <dt>{{ t.source }}</dt>
          <dd class="url">https://github.com/krocon/comic-commander-tauri</dd>
        </div>
      </dl>
      <div class="footer">
        <button type="button" class="btn primary" data-autofocus (click)="dialogs.close()">
          {{ t.close }}
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .head {
      display: flex;
      align-items: center;
      gap: var(--space-5);
      padding-block: var(--space-3);
    }
    .logo {
      flex: none;
      width: 5.5rem;
      height: 5.5rem;
    }
    .product {
      min-width: 0;
    }
    .head p {
      margin: 0;
    }
    .app-name {
      font-size: var(--font-size-title);
      font-weight: 700;
      line-height: 1.2;
    }
    .version {
      margin-block-start: var(--space-1);
      color: var(--color-text-muted);
      font-variant-numeric: tabular-nums;
      user-select: text;
    }
    .head .intro {
      margin-block-start: var(--space-3);
      line-height: 1.5;
    }
    dl {
      flex: 1;
      min-height: 0;
      margin: 0;
      overflow-y: auto;
      border-block: 1px solid var(--color-border);
    }
    dl > div {
      display: grid;
      grid-template-columns: 8rem minmax(0, 1fr);
      gap: var(--space-1) var(--space-4);
      padding-block: var(--space-3);
      line-height: 1.5;
    }
    dl > div + div {
      border-block-start: 1px solid var(--color-border);
    }
    dt {
      color: var(--color-text-muted);
    }
    dd {
      margin: 0;
    }
    .url {
      overflow-wrap: anywhere;
      user-select: text;
    }
    .footer {
      display: flex;
      justify-content: flex-end;
      padding-block-start: var(--space-2);
    }
    @media (width <= 600px) {
      .head {
        align-items: flex-start;
        gap: var(--space-4);
      }
      .logo {
        width: 3.5rem;
        height: 3.5rem;
      }
      dl > div {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutDialog {
  protected readonly dialogs = inject(DialogService);
  protected readonly t = MENUS_TEXTS;
  protected readonly info = signal<AppInfo | null>(null);
  /** Until the backend answered. */
  protected readonly name = 'Comic Commander';
  protected readonly platform = computed(() => {
    const i = this.info();
    return i ? `${OS_NAMES[i.os] ?? i.os} · ${i.arch}` : '–';
  });

  constructor() {
    inject(AboutApi)
      .appInfo()
      .then((i) => this.info.set(i))
      .catch(() => undefined);
  }
}
