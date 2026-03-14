import QRCode from "qrcode";
import { Asset, DashboardStats } from "./types";
import { getAssets, getTickets } from "./storage";

// Generate unique ID (for in-memory or UUID-friendly use)
export function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Generate QR Code
export async function generateQRCode(assetId: string): Promise<string> {
  try {
    const url = `${window.location.origin}/assets/${assetId}`;
    const qrCodeDataUrl = await QRCode.toDataURL(url, {
      width: 300,
      margin: 2,
    });
    return qrCodeDataUrl;
  } catch (error) {
    console.error("QR Code generation error:", error);
    return "";
  }
}

// Calculate depreciation using straight-line method
export function calculateDepreciation(
  acquisitionPrice: number,
  usefulLife: number,
  purchaseDate: string
): {
  annualDepreciation: number;
  accumulatedDepreciation: number;
  bookValue: number;
} {
  const annualDepreciation = acquisitionPrice / usefulLife;

  const purchaseDateTime = new Date(purchaseDate).getTime();
  const currentTime = new Date().getTime();
  const yearsElapsed =
    (currentTime - purchaseDateTime) / (1000 * 60 * 60 * 24 * 365);

  const accumulatedDepreciation = Math.min(
    annualDepreciation * yearsElapsed,
    acquisitionPrice
  );

  const bookValue = Math.max(acquisitionPrice - accumulatedDepreciation, 0);

  return {
    annualDepreciation,
    accumulatedDepreciation,
    bookValue,
  };
}

// Format currency (KRW)
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
  }).format(amount);
}

// Format date
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

// Format datetime
export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Calculate dashboard stats (async - reads from Supabase)
export async function calculateDashboardStats(
  companyId: string
): Promise<DashboardStats> {
  const [assets, tickets] = await Promise.all([
    getAssets(companyId),
    getTickets(companyId),
  ]);

  const totalAssets = assets.length;

  const totalValue = assets.reduce((sum, asset: Asset) => {
    if (asset.usefulLife) {
      const { bookValue } = calculateDepreciation(
        asset.acquisitionPrice,
        asset.usefulLife,
        asset.purchaseDate
      );
      return sum + bookValue;
    }
    return sum + asset.acquisitionPrice;
  }, 0);

  const assetsInUse = assets.filter((a) => a.status === "IN_USE").length;
  const assetsInRepair = assets.filter((a) => a.status === "REPAIR").length;
  const pendingTickets = tickets.filter((t) => t.status === "PENDING").length;

  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const expiringAssets = assets.filter((asset) => {
    if (!asset.expiryDate) return false;
    const expiryDate = new Date(asset.expiryDate);
    return expiryDate <= thirtyDaysFromNow && expiryDate >= new Date();
  }).length;

  return {
    totalAssets,
    totalValue,
    assetsInUse,
    assetsInRepair,
    pendingTickets,
    expiringAssets,
  };
}

// Get asset status label
export function getAssetStatusLabel(
  status: Asset["status"]
): string {
  const labels: Record<Asset["status"], string> = {
    STORED: "보관중",
    IN_USE: "사용중",
    REPAIR: "수리중",
    DISPOSED: "폐기",
  };
  return labels[status] || status;
}

// Get asset status color
export function getAssetStatusColor(
  status: Asset["status"]
): string {
  const colors: Record<Asset["status"], string> = {
    STORED: "bg-gray-100 text-gray-800",
    IN_USE: "bg-green-100 text-green-800",
    REPAIR: "bg-yellow-100 text-yellow-800",
    DISPOSED: "bg-red-100 text-red-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}

// Get ticket status label
export function getTicketStatusLabel(
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED"
): string {
  const labels: Record<string, string> = {
    PENDING: "대기중",
    APPROVED: "승인됨",
    REJECTED: "반려됨",
    COMPLETED: "완료",
  };
  return labels[status] || status;
}

// Get ticket status color
export function getTicketStatusColor(
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED"
): string {
  const colors: Record<string, string> = {
    PENDING: "bg-blue-100 text-blue-800",
    APPROVED: "bg-green-100 text-green-800",
    REJECTED: "bg-red-100 text-red-800",
    COMPLETED: "bg-gray-100 text-gray-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}
