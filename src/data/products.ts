// Product data for ToysZone wholesale toy website

export type Category = {
  id: string;
  label: string;
  slug: string;
};

export const categories: Category[] = [
  { id: "ALL_PRODUCTS", label: "All Products", slug: "all-products" },
  { id: "UNIQUE", label: "UNIQUE", slug: "unique" },
  { id: "REMOTE_CONTROL_CARS", label: "REMOTE CONTROL CARS", slug: "remote-control-cars" },
  { id: "DIE_CAST", label: "DIE CAST", slug: "die-cast" },
  { id: "ART_SET", label: "ART SET", slug: "art-set" },
  { id: "ATM", label: "ATM", slug: "atm" },
  { id: "BABY_ITEMS", label: "BABY ITEMS", slug: "baby-items" },
  { id: "BADMINTON", label: "BADMINTON", slug: "badminton" },
  { id: "BUBBLES", label: "BUBBLES", slug: "bubbles" },
  { id: "MUSICAL", label: "MUSICAL", slug: "musical" },
  { id: "SOFT_TOYS", label: "SOFT TOYS", slug: "soft-toys" },
  { id: "KITCHEN_SET", label: "KITCHEN SET", slug: "kitchen-set" },
];

export interface Product {
  id: string;
  name: string;
  code: string;
  price: number;
  category: string;
  image: string;
  setOf: number | null;
  hasCartonPrice: boolean;
  inStock: boolean;
}

export const products: Product[] = [
  // ── All Products (general / featured) ──────────────────────────────
  {
    id: "prod-1",
    name: "Super Action Figure Set",
    code: "7634-25",
    price: 175,
    category: "all-products",
    image: "/products/product-1.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-2",
    name: "Magic Puzzle Cube",
    code: "7634-29",
    price: 55,
    category: "all-products",
    image: "/products/product-2.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-3",
    name: "Spinning Top Launcher",
    code: "7634-30",
    price: 85,
    category: "all-products",
    image: "/products/product-3.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-4",
    name: "Mini Board Game Collection",
    code: "7634-33",
    price: 120,
    category: "all-products",
    image: "/products/product-4.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-5",
    name: "Wind-Up Walking Robot",
    code: "7634-38",
    price: 65,
    category: "all-products",
    image: "/products/product-5.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-6",
    name: "Stacking Rings Deluxe",
    code: "7634-40",
    price: 45,
    category: "all-products",
    image: "/products/product-6.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: false,
  },

  // ── Remote Control Cars ────────────────────────────────────────────
  {
    id: "prod-7",
    name: "Turbo Drift RC Car",
    code: "HK-9980",
    price: 825,
    category: "remote-control-cars",
    image: "/products/product-7.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-8",
    name: "Off-Road Monster Truck RC",
    code: "HK-9981",
    price: 750,
    category: "remote-control-cars",
    image: "/products/product-8.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-9",
    name: "Lightning Speed RC Racer",
    code: "HK-9985",
    price: 595,
    category: "remote-control-cars",
    image: "/products/product-9.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-10",
    name: "Mini RC Stunt Car",
    code: "HK-9990",
    price: 485,
    category: "remote-control-cars",
    image: "/products/product-10.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: false,
  },

  // ── Unique ─────────────────────────────────────────────────────────
  {
    id: "prod-11",
    name: "Glow-in-the-Dark Slime Kit",
    code: "Z01",
    price: 95,
    category: "unique",
    image: "/products/product-11.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-12",
    name: "Fidget Spinner Galaxy Edition",
    code: "Z02",
    price: 40,
    category: "unique",
    image: "/products/product-12.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Die Cast ───────────────────────────────────────────────────────
  {
    id: "prod-13",
    name: "Die Cast Sports Car 5-Pack",
    code: "6125",
    price: 250,
    category: "die-cast",
    image: "/products/product-13.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-14",
    name: "Die Cast Construction Vehicles",
    code: "6126",
    price: 310,
    category: "die-cast",
    image: "/products/product-14.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Art Set ────────────────────────────────────────────────────────
  {
    id: "prod-15",
    name: "Color Blast Art Set 68pc",
    code: "358-10",
    price: 195,
    category: "art-set",
    image: "/products/product-15.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-16",
    name: "Junior Artist Drawing Kit",
    code: "358-12",
    price: 130,
    category: "art-set",
    image: "/products/product-16.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── ATM ────────────────────────────────────────────────────────────
  {
    id: "prod-17",
    name: "Kids Smart ATM Bank",
    code: "ATM-001",
    price: 425,
    category: "atm",
    image: "/products/product-17.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Baby Items ─────────────────────────────────────────────────────
  {
    id: "prod-18",
    name: "Soft Rattle Set",
    code: "BB-100",
    price: 75,
    category: "baby-items",
    image: "/products/product-18.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },
  {
    id: "prod-19",
    name: "Baby Walker Push Toy",
    code: "BB-105",
    price: 350,
    category: "baby-items",
    image: "/products/product-19.jpg",
    setOf: null,
    hasCartonPrice: false,
    inStock: true,
  },

  // ── Badminton ──────────────────────────────────────────────────────
  {
    id: "prod-20",
    name: "Kids Badminton Racket Set",
    code: "BD-200",
    price: 110,
    category: "badminton",
    image: "/products/product-20.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Bubbles ────────────────────────────────────────────────────────
  {
    id: "prod-21",
    name: "Bubble Gun with LED Lights",
    code: "BUB-50",
    price: 145,
    category: "bubbles",
    image: "/products/product-21.jpg",
    setOf: 12,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Musical ────────────────────────────────────────────────────────
  {
    id: "prod-22",
    name: "Mini Electronic Keyboard",
    code: "MUS-300",
    price: 275,
    category: "musical",
    image: "/products/product-22.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },

  // ── Soft Toys ──────────────────────────────────────────────────────
  {
    id: "prod-23",
    name: "Plush Teddy Bear 12-inch",
    code: "ST-400",
    price: 180,
    category: "soft-toys",
    image: "/products/product-23.jpg",
    setOf: null,
    hasCartonPrice: false,
    inStock: true,
  },

  // ── Kitchen Set ────────────────────────────────────────────────────
  {
    id: "prod-24",
    name: "Deluxe Kitchen Play Set",
    code: "KIT-500",
    price: 395,
    category: "kitchen-set",
    image: "/products/product-24.jpg",
    setOf: null,
    hasCartonPrice: true,
    inStock: true,
  },
];
