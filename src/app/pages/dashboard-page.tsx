import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { getCurrentUser } from "../lib/auth";
import { calculateDashboardStats, formatCurrency } from "../lib/utils";
import { getAssets } from "../lib/storage";
import type { Asset, DashboardStats } from "../lib/types";
import {
  Package,
  Wallet,
  CheckCircle,
  Wrench,
  Clock,
  AlertTriangle,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";

const emptyStats: DashboardStats = {
  totalAssets: 0,
  totalValue: 0,
  assetsInUse: 0,
  assetsInRepair: 0,
  pendingTickets: 0,
  expiringAssets: 0,
};

export function DashboardPage() {
  const currentUser = getCurrentUser();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!currentUser) return;
    setError(null);
    setLoading(true);
    const companyId = currentUser.company.id;
    Promise.all([
      calculateDashboardStats(companyId),
      getAssets(companyId),
    ])
      .then(([s, a]) => {
        setStats(s);
        setAssets(a);
      })
      .catch((err) => {
        console.error("Dashboard load error:", err);
        setError(err?.message || "데이터를 불러오지 못했습니다.");
        setStats(emptyStats);
        setAssets([]);
      })
      .finally(() => setLoading(false));
  }, [currentUser?.company.id, retryKey]);

  if (!currentUser) return null;
  const { company } = currentUser;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-4">
        <p className="text-red-600">{error}</p>
        <p className="text-sm text-gray-500">
          .env에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY가 있는지 확인하거나, 로그아웃 후 다시 로그인해 보세요.
        </p>
        <button
          type="button"
          onClick={() => setRetryKey((k) => k + 1)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (loading || stats === null) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  // Asset status distribution
  const statusData = useMemo(() => {
    const statusCounts = assets.reduce(
      (acc, asset) => {
        acc[asset.status] = (acc[asset.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const labels: Record<string, string> = {
      STORED: "보관중",
      IN_USE: "사용중",
      REPAIR: "수리중",
      DISPOSED: "폐기",
    };

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: labels[status] || status,
      value: count,
    }));
  }, [assets]);

  // Asset category distribution
  const categoryData = useMemo(() => {
    const categoryCounts = assets.reduce(
      (acc, asset) => {
        acc[asset.category] = (acc[asset.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    return Object.entries(categoryCounts).map(([category, count]) => ({
      category,
      count,
    }));
  }, [assets]);

  const COLORS = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#ec4899",
  ];

  const statCards = [
    {
      title: "총 자산",
      value: stats.totalAssets,
      icon: Package,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "총 자산 가치",
      value: formatCurrency(stats.totalValue),
      icon: Wallet,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "사용중",
      value: stats.assetsInUse,
      icon: CheckCircle,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
    },
    {
      title: "수리중",
      value: stats.assetsInRepair,
      icon: Wrench,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
    },
    {
      title: "대기중 티켓",
      value: stats.pendingTickets,
      icon: Clock,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      title: "만료 예정",
      value: stats.expiringAssets,
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">대시보드</h1>
        <p className="text-gray-500 mt-1">자산 현황을 한눈에 확인하세요</p>
      </div>

      {/* Welcome Card */}
      {stats.totalAssets === 0 && (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <h3 className="font-semibold text-lg mb-2">
              👋 AssetFlow에 오신 것을 환영합니다!
            </h3>
            <p className="text-gray-700 mb-4">
              자산 관리를 시작하려면 먼저 자산을 등록해보세요. 자산 관리
              메뉴에서 새 자산을 추가할 수 있습니다.
            </p>
            <p className="text-sm text-gray-600">
              💡 <strong>팁:</strong> QR 코드를 생성하여 실제 자산에 부착하면
              쉽게 추적할 수 있습니다.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {stat.title}
              </CardTitle>
              <div className={`${stat.bgColor} p-2 rounded-lg`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>자산 상태 분포</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                데이터가 없습니다
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>카테고리별 자산</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#3b82f6" name="자산 수" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                데이터가 없습니다
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}