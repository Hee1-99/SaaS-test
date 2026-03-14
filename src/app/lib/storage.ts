import { supabase } from "./supabase";
import {
  Company,
  User,
  Asset,
  AssetHistory,
  Ticket,
  AuthState,
} from "./types";

// Local Storage Keys (auth state only - session)
const STORAGE_KEYS = {
  AUTH_STATE: "assetflow_auth_state",
} as const;

// ---- Row mappers: DB snake_case <-> App camelCase ----

function mapCompanyRow(r: Record<string, unknown>): Company {
  return {
    id: r.id as string,
    name: r.name as string,
    plan: r.plan as Company["plan"],
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : (r.created_at as Date)?.toISOString?.() ?? new Date().toISOString(),
  };
}

function mapUserRow(r: Record<string, unknown>): User {
  return {
    id: r.id as string,
    companyId: r.company_id as string,
    email: r.email as string,
    name: r.name as string,
    role: r.role as User["role"],
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : (r.created_at as Date)?.toISOString?.() ?? new Date().toISOString(),
  };
}

function mapAssetRow(r: Record<string, unknown>): Asset {
  const purchaseDate = r.purchase_date;
  const expiryDate = r.expiry_date;
  return {
    id: r.id as string,
    companyId: r.company_id as string,
    name: r.name as string,
    type: r.type as Asset["type"],
    category: r.category as string,
    status: r.status as Asset["status"],
    acquisitionPrice: Number(r.acquisition_price),
    purchaseDate:
      typeof purchaseDate === "string"
        ? purchaseDate
        : (purchaseDate as Date)?.toISOString?.()?.slice(0, 10) ??
          new Date().toISOString().slice(0, 10),
    usefulLife: r.useful_life != null ? Number(r.useful_life) : undefined,
    expiryDate:
      expiryDate != null
        ? typeof expiryDate === "string"
          ? expiryDate
          : (expiryDate as Date)?.toISOString?.()?.slice(0, 10)
        : undefined,
    assignedTo: (r.assigned_to as string) ?? undefined,
    qrCode: (r.qr_code as string) ?? undefined,
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : (r.created_at as Date)?.toISOString?.() ?? new Date().toISOString(),
    updatedAt:
      typeof r.updated_at === "string"
        ? r.updated_at
        : (r.updated_at as Date)?.toISOString?.() ?? new Date().toISOString(),
  };
}

function mapAssetHistoryRow(r: Record<string, unknown>): AssetHistory {
  return {
    id: r.id as string,
    assetId: r.asset_id as string,
    companyId: r.company_id as string,
    userId: r.user_id as string,
    action: r.action as AssetHistory["action"],
    fromValue: (r.from_value as string) ?? undefined,
    toValue: (r.to_value as string) ?? undefined,
    timestamp:
      typeof r.timestamp === "string"
        ? r.timestamp
        : (r.timestamp as Date)?.toISOString?.() ?? new Date().toISOString(),
  };
}

function mapTicketRow(r: Record<string, unknown>): Ticket {
  return {
    id: r.id as string,
    companyId: r.company_id as string,
    type: r.type as Ticket["type"],
    status: r.status as Ticket["status"],
    assetId: r.asset_id as string,
    requesterId: r.requester_id as string,
    description: (r.description as string) ?? "",
    managerId: (r.manager_id as string) ?? undefined,
    managerNote: (r.manager_note as string) ?? undefined,
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : (r.created_at as Date)?.toISOString?.() ?? new Date().toISOString(),
    updatedAt:
      typeof r.updated_at === "string"
        ? r.updated_at
        : (r.updated_at as Date)?.toISOString?.() ?? new Date().toISOString(),
  };
}

function assetToRow(asset: Asset): Record<string, unknown> {
  return {
    id: asset.id,
    company_id: asset.companyId,
    name: asset.name,
    type: asset.type,
    category: asset.category,
    status: asset.status,
    acquisition_price: asset.acquisitionPrice,
    purchase_date: asset.purchaseDate.slice(0, 10),
    useful_life: asset.usefulLife ?? null,
    expiry_date: asset.expiryDate?.slice(0, 10) ?? null,
    assigned_to: asset.assignedTo ?? null,
    qr_code: asset.qrCode ?? null,
    updated_at: new Date().toISOString(),
  };
}

function assetHistoryToRow(h: AssetHistory): Record<string, unknown> {
  return {
    id: h.id,
    asset_id: h.assetId,
    company_id: h.companyId,
    user_id: h.userId,
    action: h.action,
    from_value: h.fromValue ?? null,
    to_value: h.toValue ?? null,
  };
}

function ticketToRow(ticket: Ticket): Record<string, unknown> {
  return {
    id: ticket.id,
    company_id: ticket.companyId,
    type: ticket.type,
    status: ticket.status,
    asset_id: ticket.assetId,
    requester_id: ticket.requesterId,
    description: ticket.description,
    manager_id: ticket.managerId ?? null,
    manager_note: ticket.managerNote ?? null,
    updated_at: new Date().toISOString(),
  };
}

// ---- Supabase-backed API (async) ----

async function ensureSupabase(): Promise<NonNullable<typeof supabase>> {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env"
    );
  }
  return supabase;
}

export async function getCompanies(): Promise<Company[]> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("companies").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapCompanyRow);
}

export async function saveCompany(company: Company): Promise<void> {
  const db = await ensureSupabase();
  const row = {
    id: company.id,
    name: company.name,
    plan: company.plan,
    created_at: company.createdAt,
  };
  const { error } = await db.from("companies").upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function getCompanyById(id: string): Promise<Company | null> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("companies").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapCompanyRow(data) : null;
}

export async function getUsers(companyId?: string): Promise<User[]> {
  const db = await ensureSupabase();
  let q = db.from("users").select("*");
  if (companyId) q = q.eq("company_id", companyId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUserRow);
}

export async function saveUser(user: User): Promise<void> {
  const db = await ensureSupabase();
  const row = {
    id: user.id,
    company_id: user.companyId,
    email: user.email,
    name: user.name,
    role: user.role,
    created_at: user.createdAt,
  };
  const { error } = await db.from("users").upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function getUserById(id: string): Promise<User | null> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("users").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapUserRow(data) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("users").select("*").eq("email", email).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapUserRow(data) : null;
}

export async function getAssets(companyId: string): Promise<Asset[]> {
  const db = await ensureSupabase();
  const { data, error } = await db
    .from("assets")
    .select("*")
    .eq("company_id", companyId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapAssetRow);
}

export async function saveAsset(asset: Asset): Promise<void> {
  const db = await ensureSupabase();
  const row = assetToRow(asset);
  const { error } = await db.from("assets").upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function getAssetById(id: string): Promise<Asset | null> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("assets").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapAssetRow(data) : null;
}

export async function deleteAsset(id: string): Promise<void> {
  const db = await ensureSupabase();
  const { error } = await db.from("assets").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getAssetHistory(assetId: string): Promise<AssetHistory[]> {
  const db = await ensureSupabase();
  const { data, error } = await db
    .from("asset_history")
    .select("*")
    .eq("asset_id", assetId)
    .order("timestamp", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapAssetHistoryRow);
}

export async function saveAssetHistory(history: AssetHistory): Promise<void> {
  const db = await ensureSupabase();
  const row = assetHistoryToRow(history);
  const { error } = await db.from("asset_history").insert(row);
  if (error) throw new Error(error.message);
}

export async function getTickets(companyId: string): Promise<Ticket[]> {
  const db = await ensureSupabase();
  const { data, error } = await db
    .from("tickets")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapTicketRow);
}

export async function saveTicket(ticket: Ticket): Promise<void> {
  const db = await ensureSupabase();
  const row = ticketToRow(ticket);
  const { error } = await db.from("tickets").upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function getTicketById(id: string): Promise<Ticket | null> {
  const db = await ensureSupabase();
  const { data, error } = await db.from("tickets").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapTicketRow(data) : null;
}

// ---- Auth (still localStorage - session only) ----

export function getAuthState(): AuthState {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.AUTH_STATE);
    return data
      ? JSON.parse(data)
      : { isAuthenticated: false, user: null, company: null };
  } catch {
    return { isAuthenticated: false, user: null, company: null };
  }
}

export function saveAuthState(authState: AuthState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_STATE, JSON.stringify(authState));
  } catch (e) {
    console.error("Error saving auth state:", e);
  }
}

export function clearAuthState(): void {
  localStorage.removeItem(STORAGE_KEYS.AUTH_STATE);
}

// Demo data is now in Supabase (seeded via MCP). No-op for backward compatibility.
export function initializeDemoData(): void {
  // Data is in Supabase; nothing to do here.
}
