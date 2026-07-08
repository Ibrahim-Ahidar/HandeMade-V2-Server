/**
 * Dev-only products — prefixed [TEST], tagged "test".
 * Safe to re-run via `npm run seed:test` (skips existing names).
 */

const CATEGORY_IMAGES = {
  jewelry:
    "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=800&q=80",
  pottery:
    "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80",
  textiles:
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  woodwork:
    "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=800&q=80",
  paintings:
    "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800&q=80",
  leather:
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80",
  "candles-soaps":
    "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800&q=80",
  "glass-art":
    "https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=800&q=80",
  "mixed-materials":
    "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&q=80",
};

function img(category) {
  const url = CATEGORY_IMAGES[category] || CATEGORY_IMAGES.textiles;
  return [url, url, url];
}

export const TEST_PRODUCTS = [
  {
    sellerKey: "seller1",
    name: "[TEST] Penny Charm",
    price: 0.01,
    category: "jewelry",
    description: "One-cent listing for cart totals and checkout math.",
    longDescription: "Use this to verify subtotals, tax lines, and minimum charge handling.",
    stock: 99,
    rating: 0,
    reviewCount: 0,
    featured: false,
    tags: ["test", "checkout", "penny"],
    dimensions: "1 inch",
    materials: "Test materials only",
  },
  {
    sellerKey: "seller1",
    name: "[TEST] Splurge Sculpture",
    price: 999.99,
    originalPrice: 1299.0,
    category: "mixed-materials",
    description: "High-ticket item for price formatting and order summary layout.",
    stock: 3,
    rating: 4.2,
    reviewCount: 2,
    featured: true,
    tags: ["test", "expensive", "checkout"],
    dimensions: "12 x 8 inches",
    materials: "Test resin and brass",
  },
  {
    sellerKey: "seller2",
    name: "[TEST] Sold Out Mug",
    price: 24.0,
    category: "pottery",
    description: "Active listing with zero stock — detail page should block add-to-cart.",
    stock: 0,
    rating: 4.5,
    reviewCount: 6,
    featured: false,
    tags: ["test", "sold-out", "pottery"],
    dimensions: "12 oz",
    materials: "Stoneware clay, glaze",
  },
  {
    sellerKey: "seller2",
    name: "[TEST] Last One — Macrame Wall Piece",
    price: 38.0,
    category: "textiles",
    description: "Only one left in stock. Good for low-stock UI and quantity stepper limits.",
    stock: 1,
    rating: 4.8,
    reviewCount: 11,
    featured: false,
    tags: ["test", "low-stock", "macrame"],
    dimensions: "18 x 24 inches",
    materials: "Cotton cord, dowel",
  },
  {
    sellerKey: "seller3",
    name: "[TEST] Birch Serving Board",
    price: 54.0,
    category: "woodwork",
    description: "Woodwork category filler for filter sidebar testing.",
    stock: 8,
    rating: 4.6,
    reviewCount: 4,
    featured: false,
    tags: ["test", "woodwork", "filter"],
    dimensions: "16 x 10 inches",
    materials: "Birch, food-safe oil",
  },
  {
    sellerKey: "seller3",
    name: "[TEST] Lavender Soy Candle",
    price: 16.5,
    category: "candles-soaps",
    description: "Candles & soaps category — search tag: lavender-test-scent.",
    stock: 25,
    rating: 4.4,
    reviewCount: 9,
    featured: false,
    tags: ["test", "candle", "lavender-test-scent"],
    dimensions: "8 oz jar",
    materials: "Soy wax, cotton wick",
  },
  {
    sellerKey: "seller2",
    name: "[TEST] Stained Glass Suncatcher",
    price: 42.0,
    category: "glass-art",
    description: "Glass art listing for category and image gallery checks.",
    stock: 6,
    rating: 5.0,
    reviewCount: 3,
    featured: true,
    tags: ["test", "glass", "suncatcher"],
    dimensions: "6 inches diameter",
    materials: "Stained glass, solder, chain",
  },
  {
    sellerKey: "seller1",
    name: "[TEST] Mini Abstract Canvas",
    price: 29.0,
    category: "paintings",
    description: "Paintings category with no reviews yet.",
    stock: 4,
    rating: 0,
    reviewCount: 0,
    featured: false,
    tags: ["test", "painting", "no-reviews"],
    dimensions: "5 x 7 inches",
    materials: "Acrylic on canvas",
  },
  {
    sellerKey: "seller1",
    name: "[TEST] A Very Long Product Name For Truncation And Card Layout Testing Purposes",
    price: 12.0,
    category: "leather",
    description: "Long title to stress-test product cards, breadcrumbs, and cart line items.",
    stock: 15,
    rating: 3.9,
    reviewCount: 1,
    featured: false,
    tags: ["test", "ui", "truncation"],
    dimensions: "3 x 2 inches",
    materials: "Vegetable-tanned leather",
  },
  {
    sellerKey: "seller3",
    name: "[TEST] Bundle — Mixed Craft Kit",
    price: 49.99,
    category: "mixed-materials",
    description: "Round-number price near common free-shipping thresholds.",
    stock: 20,
    rating: 4.1,
    reviewCount: 7,
    featured: false,
    tags: ["test", "bundle", "shipping-threshold"],
    dimensions: "Assorted",
    materials: "Mixed craft supplies",
  },
];

export function withTestImages(product) {
  return {
    ...product,
    images: img(product.category),
    status: "active",
  };
}
