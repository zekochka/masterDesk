import { Component, computed, HostListener, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, ProductCategory, ProductCondition, formatMoney } from '../../models/masterdesk.models';
import { MOCK_PRODUCTS } from '../../services/mock-products';

@Component({
  selector: 'app-shop',
  imports: [RouterLink],
  templateUrl: './shop.html',
})
export class ShopPage {
  readonly categories: ('Все товары' | ProductCategory)[] = [
    'Все товары', 'Ноутбуки', 'Смартфоны', 'Компьютеры', 'Мониторы', 'Комплектующие', 'Периферия',
  ];
  readonly conditions: { label: string; value: 'all' | ProductCondition }[] = [
    { label: 'Все', value: 'all' },
    { label: 'Новые', value: 'new' },
    { label: 'Восстановленные', value: 'refurbished' },
  ];
  readonly totalCount = MOCK_PRODUCTS.length;
  readonly category = signal<'Все товары' | ProductCategory>('Все товары');
  readonly condition = signal<'all' | ProductCondition>('all');
  readonly selectedProduct = signal<Product | null>(null);
  readonly products = computed(() => MOCK_PRODUCTS.filter((product) =>
    (this.category() === 'Все товары' || product.category === this.category()) &&
    (this.condition() === 'all' || product.condition === this.condition())));
  readonly selectedSpecs = computed(() => {
    const product = this.selectedProduct();
    return product ? product.specs.split(',').map((item) => item.trim()).filter(Boolean) : [];
  });
  readonly formatMoney = formatMoney;

  setCategory(value: string): void {
    this.category.set(value as 'Все товары' | ProductCategory);
  }

  setCondition(value: string): void {
    this.condition.set(value as 'all' | ProductCondition);
  }

  resetFilters(): void {
    this.category.set('Все товары');
    this.condition.set('all');
  }

  openQuickView(product: Product): void {
    this.selectedProduct.set(product);
  }

  closeQuickView(): void {
    this.selectedProduct.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.selectedProduct()) this.closeQuickView();
  }
}
