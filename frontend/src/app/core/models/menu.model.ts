export interface Category {
  _id: string;
  name: string;
  image: string;
  isActive: boolean;
  displayOrder: number;
}

export interface ProductVariation {
  name: string;
  priceAdjustment: number;
}

export interface ProductAddOn {
  name: string;
  price: number;
}

export interface ProductIngredient {
  name: string;
  isRemovable: boolean;
}

export interface Product {
  _id: string;
  categoryId: Category | string;
  name: string;
  description: string;
  image: string;
  basePrice: number;
  variations: ProductVariation[];
  addOns: ProductAddOn[];
  ingredients: ProductIngredient[];
  isAvailable: boolean;
}

export interface MenuResponse {
  categories: Category[];
  products: Product[];
}
