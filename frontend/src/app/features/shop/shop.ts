import { DOCUMENT } from '@angular/common';
import { Component, computed, ElementRef, HostListener, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/i18n.types';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Product, ProductCategory, ProductCondition } from '../../models/masterdesk.models';
import { MOCK_PRODUCTS } from '../../services/mock-products';

export type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name-asc';

@Component({
  selector: 'app-shop',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './shop.html',
})
export class ShopPage implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  readonly i18n = inject(I18nService);

  @ViewChild('filterDrawerEl') private filterDrawerEl?: ElementRef<HTMLElement>;
  @ViewChild('quickViewDrawerEl') private quickViewDrawerEl?: ElementRef<HTMLElement>;

  readonly categories: ProductCategory[] = [
    'Ноутбуки', 'Компьютеры', 'Мониторы', 'Смартфоны', 'Комплектующие', 'Периферия',
  ];
  readonly conditions: { labelKey: TranslationKey; value: 'all' | ProductCondition }[] = [
    { labelKey: 'shop.condition.all', value: 'all' },
    { labelKey: 'shop.condition.newPlural', value: 'new' },
    { labelKey: 'shop.condition.refurbishedPlural', value: 'refurbished' },
  ];
  readonly sortOptions: { labelKey: TranslationKey; value: SortOption }[] = [
    { labelKey: 'shop.sort.default', value: 'default' },
    { labelKey: 'shop.sort.priceAsc', value: 'price-asc' },
    { labelKey: 'shop.sort.priceDesc', value: 'price-desc' },
    { labelKey: 'shop.sort.nameAsc', value: 'name-asc' },
  ];

  readonly totalCount = MOCK_PRODUCTS.length;
  readonly minBound = Math.min(...MOCK_PRODUCTS.map((p) => p.price));
  readonly maxBound = Math.max(...MOCK_PRODUCTS.map((p) => p.price));

  // Applied filter state
  readonly appliedCategories = signal<ProductCategory[]>([]);
  readonly appliedCondition = signal<'all' | ProductCondition>('all');
  readonly appliedMinPrice = signal(this.minBound);
  readonly appliedMaxPrice = signal(this.maxBound);
  readonly appliedSort = signal<SortOption>('default');

  // Draft filter state inside drawer
  readonly filterOpen = signal(false);
  readonly draftCategories = signal<ProductCategory[]>([]);
  readonly draftCondition = signal<'all' | ProductCondition>('all');
  readonly draftMinPrice = signal(this.minBound);
  readonly draftMaxPrice = signal(this.maxBound);
  readonly draftSort = signal<SortOption>('default');

  // Quick View state
  readonly selectedProduct = signal<Product | null>(null);
  private lastFocusedElement: HTMLElement | null = null;

  readonly products = computed(() => {
    this.i18n.locale();
    return this.filterAndSort(
      this.appliedCategories(),
      this.appliedCondition(),
      this.appliedMinPrice(),
      this.appliedMaxPrice(),
      this.appliedSort(),
    );
  });

  readonly draftProducts = computed(() => {
    this.i18n.locale();
    return this.filterAndSort(
      this.draftCategories(),
      this.draftCondition(),
      this.draftMinPrice(),
      this.draftMaxPrice(),
      this.draftSort(),
    );
  });

  readonly activeFilterCount = computed(() => {
    let count = this.appliedCategories().length;
    if (this.appliedCondition() !== 'all') count += 1;
    if (this.appliedMinPrice() > this.minBound || this.appliedMaxPrice() < this.maxBound) count += 1;
    if (this.appliedSort() !== 'default') count += 1;
    return count;
  });

  readonly hasPriceFilter = computed(
    () => this.appliedMinPrice() > this.minBound || this.appliedMaxPrice() < this.maxBound,
  );

  readonly sliderLeftPercent = computed(() =>
    ((this.draftMinPrice() - this.minBound) / Math.max(1, this.maxBound - this.minBound)) * 100,
  );

  readonly sliderWidthPercent = computed(() =>
    ((this.draftMaxPrice() - this.draftMinPrice()) / Math.max(1, this.maxBound - this.minBound)) * 100,
  );

  readonly selectedSpecs = computed(() => {
    const product = this.selectedProduct();
    return product ? product.specs.split(',').map((item) => item.trim()).filter(Boolean) : [];
  });

  ngOnDestroy(): void {
    this.unlockScroll();
  }

  openFilters(): void {
    this.captureFocus();
    this.draftCategories.set([...this.appliedCategories()]);
    this.draftCondition.set(this.appliedCondition());
    this.draftMinPrice.set(this.appliedMinPrice());
    this.draftMaxPrice.set(this.appliedMaxPrice());
    this.draftSort.set(this.appliedSort());
    this.filterOpen.set(true);
    this.lockScroll();
    this.focusDrawer(() => this.filterDrawerEl?.nativeElement);
  }

  closeFilters(restoreFocus = true): void {
    this.filterOpen.set(false);
    this.unlockScroll();
    if (restoreFocus) this.restoreFocus();
  }

  applyFilters(): void {
    this.appliedCategories.set([...this.draftCategories()]);
    this.appliedCondition.set(this.draftCondition());
    this.appliedMinPrice.set(this.draftMinPrice());
    this.appliedMaxPrice.set(this.draftMaxPrice());
    this.appliedSort.set(this.draftSort());
    this.closeFilters(true);
  }

  resetDraftFilters(): void {
    this.draftCategories.set([]);
    this.draftCondition.set('all');
    this.draftMinPrice.set(this.minBound);
    this.draftMaxPrice.set(this.maxBound);
    this.draftSort.set('default');
  }

  resetAllFilters(): void {
    this.resetDraftFilters();
    this.appliedCategories.set([]);
    this.appliedCondition.set('all');
    this.appliedMinPrice.set(this.minBound);
    this.appliedMaxPrice.set(this.maxBound);
    this.appliedSort.set('default');
  }

  toggleDraftCategory(category: ProductCategory): void {
    this.draftCategories.update((list) =>
      list.includes(category) ? list.filter((item) => item !== category) : [...list, category],
    );
  }

  removeAppliedCategory(category: ProductCategory): void {
    this.appliedCategories.update((list) => list.filter((item) => item !== category));
  }

  setDraftMinPrice(raw: string): void {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(this.minBound, Math.min(parsed, this.draftMaxPrice()));
    this.draftMinPrice.set(clamped);
  }

  setDraftMaxPrice(raw: string): void {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(this.maxBound, Math.max(parsed, this.draftMinPrice()));
    this.draftMaxPrice.set(clamped);
  }

  sortLabelKey(value: SortOption): TranslationKey {
    return this.sortOptions.find((item) => item.value === value)?.labelKey ?? 'shop.sort.default';
  }

  openQuickView(product: Product): void {
    this.captureFocus();
    this.selectedProduct.set(product);
    this.lockScroll();
    this.focusDrawer(() => this.quickViewDrawerEl?.nativeElement);
  }

  closeQuickView(): void {
    this.selectedProduct.set(null);
    this.unlockScroll();
    this.restoreFocus();
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    const activeDrawer = this.selectedProduct()
      ? this.quickViewDrawerEl?.nativeElement
      : this.filterOpen()
        ? this.filterDrawerEl?.nativeElement
        : null;
    if (!activeDrawer) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.selectedProduct()) this.closeQuickView();
      else this.closeFilters(true);
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event, activeDrawer);
    }
  }

  private filterAndSort(
    categories: ProductCategory[],
    condition: 'all' | ProductCondition,
    minPrice: number,
    maxPrice: number,
    sort: SortOption,
  ): Product[] {
    const filtered = MOCK_PRODUCTS.filter((product) =>
      (categories.length === 0 || categories.includes(product.category)) &&
      (condition === 'all' || product.condition === condition) &&
      product.price >= minPrice &&
      product.price <= maxPrice,
    );

    if (sort === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price);
    if (sort === 'name-asc') return [...filtered].sort((a, b) => this.i18n.compare(a.name, b.name));
    return filtered;
  }

  private captureFocus(): void {
    const active = this.document.activeElement;
    this.lastFocusedElement = active instanceof HTMLElement ? active : null;
  }

  private restoreFocus(): void {
    const target = this.lastFocusedElement;
    this.lastFocusedElement = null;
    if (target && target.isConnected) {
      requestAnimationFrame(() => target.focus());
    }
  }

  private lockScroll(): void {
    this.document.body.style.overflow = 'hidden';
  }

  private unlockScroll(): void {
    if (!this.filterOpen() && !this.selectedProduct()) {
      this.document.body.style.overflow = '';
    }
  }

  private focusDrawer(getEl: () => HTMLElement | undefined): void {
    requestAnimationFrame(() => {
      const container = getEl();
      if (!container) return;
      const focusable = this.getFocusable(container);
      (focusable[0] ?? container).focus();
    });
  }

  private trapFocus(event: KeyboardEvent, container: HTMLElement): void {
    const focusable = this.getFocusable(container);
    if (focusable.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = this.document.activeElement;
    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  private getFocusable(container: HTMLElement): HTMLElement[] {
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
      (el) => el.offsetParent !== null || el === this.document.activeElement,
    );
  }
}
