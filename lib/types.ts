export type Role = 'owner' | 'admin' | 'manager' | 'staff' | 'viewer';

export type Profile = {
  id: string;
  orgId: string;
  name: string;
  email: string;
  role: Role;
  colour: string;
  status: string;
};

export type Org = {
  id: string;
  name: string;
  industry: string;
  currency: string;
  timezone: string;
  plan: string;
  lowStockBuffer: number;
};

export type Location = {
  id: string;
  name: string;
  code: string;
  address: string;
  kind: 'store' | 'warehouse' | 'van' | 'other';
  isDefault: boolean;
};

export type Supplier = {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  notes: string;
};

export type Category = { id: string; name: string };

export type Product = {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string | null;
  supplierId: string | null;
  unit: string;
  cost: number;
  price: number;
  reorderPoint: number;
  reorderQty: number;
  description: string;
  status: 'active' | 'archived';
  createdAt: number;
};

export type Variant = {
  id: string;
  productId: string;
  name: string;
  sku: string;
  barcode: string;
  cost: number | null;
  price: number | null;
  reorderPoint: number | null;
  attributes: Record<string, string>;
};

export type StockRow = { variantId: string; locationId: string; quantity: number; updatedAt: number };

export type MovementKind = 'in' | 'out' | 'adjust';

export type Movement = {
  id: string;
  variantId: string;
  locationId: string;
  kind: MovementKind;
  quantity: number;
  reason: string;
  reference: string;
  note: string;
  unitCost: number | null;
  balanceAfter: number | null;
  actorId: string | null;
  createdAt: number;
};

export type POStatus = 'draft' | 'sent' | 'partial' | 'received' | 'cancelled';

export type PurchaseOrder = {
  id: string;
  supplierId: string | null;
  number: string;
  status: POStatus;
  expectedAt: string | null;
  notes: string;
  total: number;
  createdAt: number;
  receivedAt: number | null;
};

export type POLine = {
  id: string;
  poId: string;
  variantId: string;
  quantity: number;
  receivedQty: number;
  unitCost: number;
};

export type Stocktake = {
  id: string;
  locationId: string;
  status: 'open' | 'completed' | 'cancelled';
  note: string;
  createdAt: number;
  completedAt: number | null;
};

export type StocktakeLine = {
  id: string;
  stocktakeId: string;
  variantId: string;
  expected: number;
  counted: number | null;
};

export type AuditRow = {
  id: string;
  actorId: string | null;
  action: string;
  target: string;
  detail: string;
  createdAt: number;
};

export const ROLES: Role[] = ['owner', 'admin', 'manager', 'staff', 'viewer'];

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
  viewer: 'Viewer',
};

export const IN_REASONS = ['purchase_order', 'return', 'transfer_in', 'production', 'found', 'opening'] as const;
export const OUT_REASONS = ['sale', 'waste', 'damaged', 'transfer_out', 'sample', 'internal_use'] as const;
export const ADJUST_REASONS = ['stocktake_found', 'stocktake_lost', 'correction'] as const;

export const REASON_LABELS: Record<string, string> = {
  purchase_order: 'Purchase order received',
  return: 'Customer return',
  transfer_in: 'Transfer in',
  transfer_out: 'Transfer out',
  production: 'Production / build',
  found: 'Found in stock',
  opening: 'Opening balance',
  sale: 'Sale',
  waste: 'Waste / spoilage',
  damaged: 'Damaged',
  sample: 'Sample / giveaway',
  internal_use: 'Internal use',
  stocktake_found: 'Stocktake: found',
  stocktake_lost: 'Stocktake: short',
  correction: 'Correction',
  transfer: 'Transfer',
  other: 'Other',
};

export const PO_STATUS_LABELS: Record<POStatus, string> = {
  draft: 'Draft',
  sent: 'Sent to supplier',
  partial: 'Partially received',
  received: 'Received',
  cancelled: 'Cancelled',
};
