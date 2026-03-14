import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import {
  getAssetById,
  getUserById,
  saveTicket,
  saveAsset,
  saveAssetHistory,
} from "../lib/storage";
import type { Asset, User } from "../lib/types";
import { getCurrentUser } from "../lib/auth";
import {
  formatDateTime,
  getTicketStatusLabel,
  getTicketStatusColor,
  generateId,
} from "../lib/utils";
import { Ticket } from "../lib/types";
import { toast } from "sonner";
import { CheckCircle, XCircle } from "lucide-react";

interface TicketDetailDialogProps {
  ticket: Ticket;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TicketDetailDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: TicketDetailDialogProps) {
  const currentUser = getCurrentUser();
  const [managerNote, setManagerNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [requester, setRequester] = useState<User | null>(null);
  const [manager, setManager] = useState<User | null>(null);

  useEffect(() => {
    if (!open || !ticket) return;
    getAssetById(ticket.assetId).then(setAsset);
    getUserById(ticket.requesterId).then(setRequester);
    if (ticket.managerId) {
      getUserById(ticket.managerId).then(setManager);
    } else {
      setManager(null);
    }
  }, [open, ticket?.id, ticket?.assetId, ticket?.requesterId, ticket?.managerId]);

  if (!currentUser) return null;

  const { user } = currentUser;

  const canApprove = ["SUPER_ADMIN", "MANAGER"].includes(user.role);
  const isPending = ticket.status === "PENDING";

  const handleApprove = async (approved: boolean) => {
    if (!asset) return;

    setIsProcessing(true);

    try {
      const updatedTicket: Ticket = {
        ...ticket,
        status: approved ? "APPROVED" : "REJECTED",
        managerId: user.id,
        managerNote: managerNote || undefined,
        updatedAt: new Date().toISOString(),
      };

      await saveTicket(updatedTicket);

      if (approved) {
        let newStatus = asset.status;
        let newAssignedTo = asset.assignedTo;

        switch (ticket.type) {
          case "REQUEST":
            newStatus = "IN_USE";
            newAssignedTo = ticket.requesterId;
            break;
          case "REPAIR":
            newStatus = "REPAIR";
            break;
          case "RETURN":
            newStatus = "STORED";
            newAssignedTo = undefined;
            break;
        }

        const updatedAsset = {
          ...asset,
          status: newStatus,
          assignedTo: newAssignedTo,
          updatedAt: new Date().toISOString(),
        };

        await saveAsset(updatedAsset);

        await saveAssetHistory({
          id: generateId(),
          assetId: asset.id,
          companyId: asset.companyId,
          userId: user.id,
          action: "STATUS_CHANGED",
          fromValue: asset.status,
          toValue: newStatus,
          timestamp: new Date().toISOString(),
        });
      }

      toast.success(
        approved
          ? "티켓이 승인되었습니다."
          : "티켓이 반려되었습니다."
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error("Error processing ticket:", error);
      toast.error("티켓 처리에 실패했습니다.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      REQUEST: "신규 요청",
      REPAIR: "수리 요청",
      RETURN: "반납 요청",
    };
    return labels[type] || type;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>티켓 상세</DialogTitle>
          <DialogDescription>티켓 정보를 확인하세요</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="outline">{getTypeLabel(ticket.type)}</Badge>
              <Badge
                className={getTicketStatusColor(ticket.status)}
                variant="secondary"
              >
                {getTicketStatusLabel(ticket.status)}
              </Badge>
            </div>
            <p className="text-sm text-gray-500">
              {formatDateTime(ticket.createdAt)}
            </p>
          </div>

          <Separator />

          {/* Asset & Requester Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-600">자산</Label>
              <p className="font-medium">{asset?.name || "알 수 없음"}</p>
              {asset && (
                <p className="text-sm text-gray-500">{asset.category}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-gray-600">요청자</Label>
              <p className="font-medium">{requester?.name || "알 수 없음"}</p>
              {requester && (
                <p className="text-sm text-gray-500">{requester.email}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-gray-600">상세 내용</Label>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="whitespace-pre-wrap">{ticket.description}</p>
            </div>
          </div>

          {/* Manager Response */}
          {ticket.managerNote && (
            <div className="space-y-2">
              <Label className="text-gray-600">매니저 응답</Label>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="whitespace-pre-wrap">{ticket.managerNote}</p>
                {manager && (
                  <p className="text-sm text-gray-600 mt-2">
                    - {manager.name}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Approval Section */}
          {canApprove && isPending && (
            <>
              <Separator />
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="managerNote">매니저 메모 (선택)</Label>
                  <Textarea
                    id="managerNote"
                    value={managerNote}
                    onChange={(e) => setManagerNote(e.target.value)}
                    placeholder="승인 또는 반려 사유를 입력하세요..."
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleApprove(false)}
                    variant="destructive"
                    disabled={isProcessing}
                    className="flex-1"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    반려
                  </Button>
                  <Button
                    onClick={() => handleApprove(true)}
                    disabled={isProcessing}
                    className="flex-1"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    승인
                  </Button>
                </div>
              </div>
            </>
          )}

          {!canApprove && isPending && (
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-800">
                매니저의 승인을 기다리고 있습니다.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
