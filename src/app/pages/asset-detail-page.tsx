import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  getAssetById,
  getAssetHistory,
  getUsers,
  deleteAsset,
} from "../lib/storage";
import type { Asset, AssetHistory, User } from "../lib/types";
import { getCurrentUser } from "../lib/auth";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getAssetStatusLabel,
  getAssetStatusColor,
  calculateDepreciation,
} from "../lib/utils";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Calendar,
  DollarSign,
  User as UserIcon,
  History,
  TrendingDown,
} from "lucide-react";
import { AssetFormDialog } from "../components/asset-form-dialog";
import { AssetQRDialog } from "../components/asset-qr-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { toast } from "sonner";

export function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [history, setHistory] = useState<AssetHistory[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const refetch = () => setRefresh((r) => r + 1);

  useEffect(() => {
    if (!id || !currentUser) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getAssetById(id),
      getAssetHistory(id),
      getUsers(currentUser.company.id),
    ]).then(([a, h, u]) => {
      if (!cancelled) {
        setAsset(a ?? null);
        setHistory(h);
        setUsers(u);
      }
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, currentUser?.company.id, refresh]);

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">로그인이 필요합니다.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  if (!asset || !id) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">자산을 찾을 수 없습니다.</p>
      </div>
    );
  }

  const { user } = currentUser;
  const canEdit = ["SUPER_ADMIN", "MANAGER"].includes(user.role);

  const assignedUser = asset.assignedTo
    ? users.find((u) => u.id === asset.assignedTo) ?? null
    : null;

  const depreciation =
    asset.type === "TANGIBLE" && asset.usefulLife
      ? calculateDepreciation(
          asset.acquisitionPrice,
          asset.usefulLife,
          asset.purchaseDate
        )
      : null;

  const handleDelete = async () => {
    await deleteAsset(asset.id);
    toast.success("자산이 삭제되었습니다.");
    navigate("/assets");
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      CREATED: "생성됨",
      ASSIGNED: "할당됨",
      UNASSIGNED: "할당 해제됨",
      STATUS_CHANGED: "상태 변경됨",
      UPDATED: "수정됨",
    };
    return labels[action] || action;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/assets">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{asset.name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline">
                {asset.type === "TANGIBLE" ? "유형 자산" : "무형 자산"}
              </Badge>
              <Badge
                className={getAssetStatusColor(asset.status)}
                variant="secondary"
              >
                {getAssetStatusLabel(asset.status)}
              </Badge>
            </div>
          </div>
        </div>

        {canEdit && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsQRDialogOpen(true)}>
              QR 코드
            </Button>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(true)}>
              <Edit className="w-4 h-4 mr-2" />
              수정
            </Button>
            <Button
              variant="destructive"
              onClick={() => setIsDeleteDialogOpen(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              삭제
            </Button>
          </div>
        )}
      </div>

      {/* Main Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              재무 정보
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">취득가액</span>
              <span className="font-semibold">
                {formatCurrency(asset.acquisitionPrice)}
              </span>
            </div>
            {depreciation && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-600">연간 감가상각</span>
                  <span className="font-semibold">
                    {formatCurrency(depreciation.annualDepreciation)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">누적 감가상각</span>
                  <span className="font-semibold text-red-600">
                    -{formatCurrency(depreciation.accumulatedDepreciation)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-gray-600">장부가액</span>
                  <span className="font-bold text-lg">
                    {formatCurrency(depreciation.bookValue)}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              날짜 정보
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">구매일</span>
              <span className="font-semibold">
                {formatDate(asset.purchaseDate)}
              </span>
            </div>
            {asset.expiryDate && (
              <div className="flex justify-between">
                <span className="text-gray-600">만료일</span>
                <span className="font-semibold">
                  {formatDate(asset.expiryDate)}
                </span>
              </div>
            )}
            {asset.usefulLife && (
              <div className="flex justify-between">
                <span className="text-gray-600">내용연수</span>
                <span className="font-semibold">{asset.usefulLife}년</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600">등록일</span>
              <span className="font-semibold">
                {formatDate(asset.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="w-5 h-5" />
              할당 정보
            </CardTitle>
          </CardHeader>
          <CardContent>
            {assignedUser ? (
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">이름</span>
                  <span className="font-semibold">{assignedUser.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">이메일</span>
                  <span className="font-semibold">{assignedUser.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">역할</span>
                  <Badge variant="outline">{assignedUser.role}</Badge>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">할당되지 않음</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5" />
              기타 정보
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">카테고리</span>
              <span className="font-semibold">{asset.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">자산 ID</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                {asset.id}
              </code>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            변경 이력
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>작업</TableHead>
                  <TableHead>사용자</TableHead>
                  <TableHead>일시</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((entry) => {
                  const historyUser = users.find((u) => u.id === entry.userId);
                  return (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Badge variant="outline">
                          {getActionLabel(entry.action)}
                        </Badge>
                      </TableCell>
                      <TableCell>{historyUser?.name || "알 수 없음"}</TableCell>
                      <TableCell>{formatDateTime(entry.timestamp)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="text-gray-500 text-center py-4">
              변경 이력이 없습니다.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      {canEdit && (
        <>
          <AssetFormDialog
            open={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            asset={asset}
            onSuccess={refetch}
          />

          <AssetQRDialog
            assetId={id}
            open={isQRDialogOpen}
            onOpenChange={setIsQRDialogOpen}
          />

          <AlertDialog
            open={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>자산을 삭제하시겠습니까?</AlertDialogTitle>
                <AlertDialogDescription>
                  이 작업은 되돌릴 수 없습니다. 자산과 관련된 모든 이력이
                  삭제됩니다.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>
                  삭제
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
