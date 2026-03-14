// Core types for AssetFlow

export type UserRole = "SUPER_ADMIN" | "MANAGER" | "MEMBER";

export type AssetType = "TANGIBLE" | "INTANGIBLE";

export type AssetStatus = "STORED" | "IN_USE" | "REPAIR" | "DISPOSED";

export type TicketType = "REQUEST" | "REPAIR" | "RETURN";

export type TicketStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export interface Company {
  id: string;
  name: string;
  plan: "FREE" | "PRO" | "ENTERPRISE";
  createdAt: string;
}

export interface User {
  id: string;
  companyId: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Asset {
  id: string;
  companyId: string;
  name: string;
  type: AssetType;
  category: string;
  status: AssetStatus;
  acquisitionPrice: number;
  purchaseDate: string;
  usefulLife?: number; // in years, for depreciation
  expiryDate?: string; // for intangible assets
  assignedTo?: string; // user id
  qrCode?: string; // base64 QR code image
  createdAt: string;
  updatedAt: string;
}

export interface AssetHistory {
  id: string;
  assetId: string;
  companyId: string;
  userId: string;
  action: "CREATED" | "ASSIGNED" | "UNASSIGNED" | "STATUS_CHANGED" | "UPDATED";
  fromValue?: string;
  toValue?: string;
  timestamp: string;
}

export interface Ticket {
  id: string;
  companyId: string;
  type: TicketType;
  status: TicketStatus;
  assetId: string;
  requesterId: string;
  description: string;
  managerId?: string; // who approved/rejected
  managerNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  company: Company | null;
}

export interface DashboardStats {
  totalAssets: number;
  totalValue: number;
  assetsInUse: number;
  assetsInRepair: number;
  pendingTickets: number;
  expiringAssets: number; // expiring in 30 days
}
