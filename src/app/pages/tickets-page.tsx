import { useState, useEffect, useMemo } from "react";
import { Button } from "../components/ui/button";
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
import { getTickets, getAssets, getUsers } from "../lib/storage";
import {
  formatDateTime,
  getTicketStatusLabel,
  getTicketStatusColor,
} from "../lib/utils";
import { Plus } from "lucide-react";
import { TicketFormDialog } from "../components/ticket-form-dialog";
import { TicketDetailDialog } from "../components/ticket-detail-dialog";
import { Ticket } from "../lib/types";

export function TicketsPage() {
  const currentUser = getCurrentUser();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [assets, setAssets] = useState<Awaited<ReturnType<typeof getAssets>>>([]);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof getUsers>>>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const refetch = () => setRefresh((r) => r + 1);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getTickets(currentUser.company.id),
      getAssets(currentUser.company.id),
      getUsers(currentUser.company.id),
    ]).then(([t, a, u]) => {
      if (!cancelled) {
        setTickets(t);
        setAssets(a);
        setUsers(u);
      }
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentUser?.company.id, refresh]);

  if (!currentUser) return null;

  const { company, user } = currentUser;

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;
      const matchesType = typeFilter === "ALL" || ticket.type === typeFilter;

      if (user.role === "MEMBER") {
        return (
          matchesStatus && matchesType && ticket.requesterId === user.id
        );
      }

      return matchesStatus && matchesType;
    });
  }, [tickets, statusFilter, typeFilter, user]);

  const getAssetName = (assetId: string) => {
    const asset = assets.find((a) => a.id === assetId);
    return asset ? asset.name : "알 수 없음";
  };

  const getRequesterName = (requesterId: string) => {
    const requester = users.find((u) => u.id === requesterId);
    return requester ? requester.name : "알 수 없음";
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      REQUEST: "신규 요청",
      REPAIR: "수리 요청",
      RETURN: "반납 요청",
    };
    return labels[type] || type;
  };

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
          <h1 className="text-3xl font-bold text-gray-900">티켓</h1>
          <p className="text-gray-500 mt-1">자산 요청을 관리하세요</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          티켓 생성
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center bg-white p-4 rounded-lg border border-gray-200">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="상태" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">모든 상태</SelectItem>
            <SelectItem value="PENDING">대기중</SelectItem>
            <SelectItem value="APPROVED">승인됨</SelectItem>
            <SelectItem value="REJECTED">반려됨</SelectItem>
            <SelectItem value="COMPLETED">완료</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="유형" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">모든 유형</SelectItem>
            <SelectItem value="REQUEST">신규 요청</SelectItem>
            <SelectItem value="REPAIR">수리 요청</SelectItem>
            <SelectItem value="RETURN">반납 요청</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>유형</TableHead>
              <TableHead>자산</TableHead>
              <TableHead>요청자</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>생성일</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTickets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">
                  <p className="text-gray-500">
                    {statusFilter !== "ALL" || typeFilter !== "ALL"
                      ? "검색 결과가 없습니다."
                      : "등록된 티켓이 없습니다."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredTickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setSelectedTicket(ticket)}
                >
                  <TableCell>
                    <Badge variant="outline">{getTypeLabel(ticket.type)}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {getAssetName(ticket.assetId)}
                  </TableCell>
                  <TableCell>{getRequesterName(ticket.requesterId)}</TableCell>
                  <TableCell>
                    <Badge
                      className={getTicketStatusColor(ticket.status)}
                      variant="secondary"
                    >
                      {getTicketStatusLabel(ticket.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDateTime(ticket.createdAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialogs */}
      <TicketFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={refetch}
      />

      {selectedTicket && (
        <TicketDetailDialog
          ticket={selectedTicket}
          open={!!selectedTicket}
          onOpenChange={(open) => !open && setSelectedTicket(null)}
          onSuccess={refetch}
        />
      )}
    </div>
  );
}
