export interface User {
  id: number;
  name: string;
  email: string;
  role: 'owner' | 'admin';
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  items_count?: number;
}

export interface Supplier {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface Item {
  id: number;
  code: string;
  name: string;
  category_id?: number | null;
  category?: Category | null;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  is_low_stock: boolean;
  description?: string | null;
}

export interface StockIn {
  id: number;
  transaction_date: string;
  item_id: number;
  item?: Item;
  supplier_id?: number | null;
  supplier?: Supplier | null;
  user_id?: number | null;
  user?: { id: number; name: string } | null;
  quantity: number;
  notes?: string | null;
}

export interface StockOut {
  id: number;
  transaction_date: string;
  item_id: number;
  item?: Item;
  user_id?: number | null;
  user?: { id: number; name: string } | null;
  quantity: number;
  destination?: string | null;
  notes?: string | null;
}

export interface DailyMutationPoint {
  date: string;
  label: string;
  stock_in: number;
  stock_out: number;
}

export interface CategoryStockPoint {
  name: string;
  items_count: number;
  total_stock: number;
}

export interface ItemMutation {
  id: string;
  type: 'in' | 'out';
  transaction_date: string;
  quantity: number;
  party: string;
  notes?: string | null;
  user_name: string;
}

export interface DashboardResponse {
  summary: {
    total_items: number;
    total_stock_units: number;
    total_categories: number;
    total_suppliers: number;
    low_stock_count: number;
  };
  low_stock_items: Item[];
  recent_stock_ins: StockIn[];
  recent_stock_outs: StockOut[];
  daily_mutations: DailyMutationPoint[];
  stock_by_category: CategoryStockPoint[];
}

export interface InventoryReportRow {
  id: number;
  code: string;
  name: string;
  category?: string | null;
  unit: string;
  total_in: number;
  total_out: number;
  current_stock: number;
  minimum_stock: number;
  is_low_stock: boolean;
}
