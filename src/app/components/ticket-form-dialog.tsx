import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { TicketSchema, TicketInput } from "../lib/validations";
import { getCurrentUser } from "../lib/auth";
import { saveTicket, getAssets } from "../lib/storage";
import { generateId } from "../lib/utils";
import { Ticket } from "../lib/types";
import { toast } from "sonner";

interface TicketFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TicketFormDialog({
  open,
  onOpenChange,
  onSuccess,
}: TicketFormDialogProps) {
  const currentUser = getCurrentUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [assets, setAssets] = useState<Awaited<ReturnType<typeof getAssets>>>([]);

  useEffect(() => {
    if (open && currentUser) {
      getAssets(currentUser.company.id).then(setAssets);
    }
  }, [open, currentUser?.company.id]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TicketInput>({
    resolver: zodResolver(TicketSchema),
  });

  const onSubmit = async (data: TicketInput) => {
    if (!currentUser) return;

    setIsSubmitting(true);
    try {
      const ticket: Ticket = {
        id: generateId(),
        companyId: currentUser.company.id,
        type: data.type,
        status: "PENDING",
        assetId: data.assetId,
        requesterId: currentUser.user.id,
        description: data.description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveTicket(ticket);

      toast.success("티켓이 생성되었습니다.");
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (e) {
      console.error(e);
      toast.error("티켓 생성에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>티켓 생성</DialogTitle>
          <DialogDescription>
            자산 요청 티켓을 생성하세요.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type">요청 유형 *</Label>
            <Select
              value={watch("type")}
              onValueChange={(value) =>
                setValue("type", value as "REQUEST" | "REPAIR" | "RETURN")
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="요청 유형 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="REQUEST">신규 요청</SelectItem>
                <SelectItem value="REPAIR">수리 요청</SelectItem>
                <SelectItem value="RETURN">반납 요청</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-red-600">{errors.type.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="assetId">자산 *</Label>
            <Select
              value={watch("assetId")}
              onValueChange={(value) => setValue("assetId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="자산 선택" />
              </SelectTrigger>
              <SelectContent>
                {assets.map((asset) => (
                  <SelectItem key={asset.id} value={asset.id}>
                    {asset.name} ({asset.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.assetId && (
              <p className="text-sm text-red-600">{errors.assetId.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">상세 내용 *</Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder="요청 사유를 상세히 입력해주세요..."
              rows={4}
            />
            {errors.description && (
              <p className="text-sm text-red-600">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "생성 중..." : "생성"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
