import { User, Company } from "./types";
import {
  getUserByEmail,
  getCompanyById,
  saveAuthState,
  clearAuthState,
  getAuthState,
} from "./storage";

export async function login(email: string): Promise<{
  success: boolean;
  user?: User;
  company?: Company;
  error?: string;
}> {
  const user = await getUserByEmail(email);

  if (!user) {
    return {
      success: false,
      error: "해당 이메일로 등록된 사용자가 없습니다.",
    };
  }

  const company = await getCompanyById(user.companyId);

  if (!company) {
    return {
      success: false,
      error: "회사 정보를 찾을 수 없습니다.",
    };
  }

  saveAuthState({
    isAuthenticated: true,
    user,
    company,
  });

  return {
    success: true,
    user,
    company,
  };
}

export function logout(): void {
  clearAuthState();
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getCurrentUser():
  | { user: User; company: Company }
  | null {
  const authState = getAuthState();
  if (authState.isAuthenticated && authState.user && authState.company) {
    const companyId = authState.company.id;
    // Supabase uses UUIDs; old demo data used "demo-company-1" etc. → clear invalid session
    if (!UUID_REGEX.test(companyId)) {
      clearAuthState();
      return null;
    }
    return {
      user: authState.user,
      company: authState.company,
    };
  }
  return null;
}

export function isAuthenticated(): boolean {
  const authState = getAuthState();
  if (!authState.isAuthenticated || !authState.company) return false;
  if (!UUID_REGEX.test(authState.company.id)) {
    clearAuthState();
    return false;
  }
  return true;
}

export function hasRole(
  allowedRoles: Array<"SUPER_ADMIN" | "MANAGER" | "MEMBER">
): boolean {
  const currentUser = getCurrentUser();
  if (!currentUser) return false;
  return allowedRoles.includes(currentUser.user.role);
}
