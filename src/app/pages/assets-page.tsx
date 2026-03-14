import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { getCurrentUser } from "../lib/auth";
import { getAssets, getUsers } from "../lib/storage";
import {
  formatCurrency,
  formatDate,
  getAssetStatusLabel,
  getAssetStatusColor,
} from "../lib/utils";
import { Plus, Search, Eye, QrCode } from "lucide-react";
import { AssetFormDialog } from "../components/asset-form-dialog";
import { AssetQRDialog } from "../components/asset-qr-dialog";

export function AssetsPage() {
  const currentUser = getCurrentUser();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedAssetForQR, setSelectedAssetForQR] = useState<string | null>(
    null
  );

  const [assets, setAssets] = useState<Awaited<ReturnType<typeof getAssets>>>([]);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof getUsers>>>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const refetch = () => setRefresh((r) => r + 1);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([getAssets(currentUser.company.id), getUsers(currentUser.company.id)])
      .then(([a, u]) => {
        if (!cancelled) {
          setAssets(a);
          setUsers(u);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentUser?.company.id, refresh]);

  if (!currentUser) return null;

  const { company, user } = currentUser;

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || asset.status === statusFilter;

      const matchesType = typeFilter === "ALL" || asset.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [assets, searchQuery, statusFilter, typeFilter]);

  const getUserName = (userId?: string) => {
    if (!userId) return "-";
    const user = users.find((u) => u.id === userId);
    return user ? user.name : "알 수 없음";
  };

  const canCreateAsset = ["SUPER_ADMIN", "MANAGER"].includes(user.role);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">자산 관리</h1>
          <p className="text-gray-500 mt-1">
            회사의 모든 자산을 관리하세요
          </p>
        </div>
        {canCreateAsset && (
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            자산 등록
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="자산 이름 또는 카테고리로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="상태" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">모든 상태</SelectItem>
            <SelectItem value="STORED">보관중</SelectItem>
            <SelectItem value="IN_USE">사용중</SelectItem>
            <SelectItem value="REPAIR">수리중</SelectItem>
            <SelectItem value="DISPOSED">폐기</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="유형" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">모든 유형</SelectItem>
            <SelectItem value="TANGIBLE">유형 자산</SelectItem>
            <SelectItem value="INTANGIBLE">무형 자산</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Assets Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>자산명</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>카테고리</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>할당</TableHead>
              <TableHead>취득가액</TableHead>
              <TableHead>구매일</TableHead>
              <TableHead className="text-right">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAssets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  <p className="text-gray-500">
                    {searchQuery || statusFilter !== "ALL" || typeFilter !== "ALL"
                      ? "검색 결과가 없습니다."
                      : "등록된 자산이 없습니다."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredAssets.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell className="font-medium">{asset.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {asset.type === "TANGIBLE" ? "유형" : "무형"}
                    </Badge>
                  </TableCell>
                  <TableCell>{asset.category}</TableCell>
                  <TableCell>
                    <Badge
                      className={getAssetStatusColor(asset.status)}
                      variant="secondary"
                    >
                      {getAssetStatusLabel(asset.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{getUserName(asset.assignedTo)}</TableCell>
                  <TableCell>{formatCurrency(asset.acquisitionPrice)}</TableCell>
                  <TableCell>{formatDate(asset.purchaseDate)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/assets/${asset.id}`}>
                          <Eye className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedAssetForQR(asset.id)}
                      >
                        <QrCode className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialogs */}
      <AssetFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={refetch}
      />

      {selectedAssetForQR && (
        <AssetQRDialog
          assetId={selectedAssetForQR}
          open={!!selectedAssetForQR}
          onOpenChange={(open) => !open && setSelectedAssetForQR(null)}
        />
      )}
    </div>
  );
}
