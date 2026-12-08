import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslatePipe } from '../core/i18n/translate.pipe';

@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  template: `
    <div class="modal-backdrop" (click)="cancel.emit()">
      <section class="dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" (click)="$event.stopPropagation()">
        <div class="confirm-icon">!</div>
        <h2 id="confirm-title">{{ title || ('common.confirmTitle' | t) }}</h2>
        <p>{{ description || ('common.confirmDescription' | t) }}</p>
        <div class="dialog-actions">
          <button class="button button-secondary" type="button" (click)="cancel.emit()">{{ 'common.cancel' | t }}</button>
          <button class="button button-danger" type="button" (click)="confirm.emit()">{{ confirmText || ('common.delete' | t) }}</button>
        </div>
      </section>
    </div>
  `,
})
export class ConfirmDialog {
  @Input() title = '';
  @Input() description = '';
  @Input() confirmText = '';
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
