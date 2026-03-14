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
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  AssetRegistrationSchema,
  AssetRegistrationInput,
} from "../lib/validations";
import { getCurrentUser } from "../lib/auth";
import { saveAsset, saveAssetHistory, getUsers } from "../lib/storage";
import { generateId, generateQRCode } from "../lib/utils";
import { Asset, AssetHistory } from "../lib/types";
import { toast } from "sonner";

interface AssetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset;
  onSuccess?: () => void;
}

const ASSET_CATEGORIES = [
  "노트북",
  "데스크톱",
  "모니터",
  "키보드",
  "마우스",
  "책상",
  "의자",
  "에어컨",
  "냉장고",
  "도메인",
  "소프트웨어 구독",
  "기타",
];

export function AssetFormDialog({
  open,
  onOpenChange,
  asset,
  onSuccess,
}: AssetFormDialogProps) {
  const currentUser = getCurrentUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof getUsers>>>([]);

  useEffect(() => {
    if (open && currentUser) {
      getUsers(currentUser.company.id).then(setUsers);
    }
  }, [open, currentUser?.company.id]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AssetRegistrationInput>({
    resolver: zodResolver(AssetRegistrationSchema),
    defaultValues: asset
      ? {
          name: asset.name,
          type: asset.type,
          category: asset.category,
          acquisitionPrice: asset.acquisitionPrice,
          purchaseDate: asset.purchaseDate,
          usefulLife: asset.usefulLife,
          expiryDate: asset.expiryDate,
          assignedTo: asset.assignedTo,
        }
      : {
          type: "TANGIBLE",
          category: "",
        },
  });

  const assetType = watch("type");

  const onSubmit = async (data: AssetRegistrationInput) => {
    if (!currentUser) return;

    setIsSubmitting(true);

    try {
      const isNew = !asset;
      const assetId = asset?.id || generateId();

      // Generate QR code for new assets
      let qrCode = asset?.qrCode;
      if (isNew) {
        qrCode = await generateQRCode(assetId);
      }

      const newAsset: Asset = {
        id: assetId,
        companyId: currentUser.company.id,
        name: data.name,
        type: data.type,
        category: data.category,
        status: asset?.status || "STORED",
        acquisitionPrice: data.acquisitionPrice,
        purchaseDate: data.purchaseDate,
        usefulLife: data.usefulLife,
        expiryDate: data.expiryDate,
        assignedTo: data.assignedTo,
        qrCode,
        createdAt: asset?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveAsset(newAsset);

      const history: AssetHistory = {
        id: generateId(),
        assetId,
        companyId: currentUser.company.id,
        userId: currentUser.user.id,
        action: isNew ? "CREATED" : "UPDATED",
        timestamp: new Date().toISOString(),
      };
      await saveAssetHistory(history);

      toast.success(isNew ? "자산이 등록되었습니다." : "자산이 수정되었습니다.");
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error("Error saving asset:", error);
      toast.error("자산 저장에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {asset ? "자산 수정" : "자산 등록"}
          </DialogTitle>
          <DialogDescription>
            {asset
              ? "자산 정보를 수정하세요."
              : "새로운 자산을 등록하세요."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">자산명 *</Label>
              <Input
                id="name"
                {...register("name")}
                placeholder="MacBook Pro 16"
              />
              {errors.name && (
                <p className="text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">자산 유형 *</Label>
              <Select
                value={assetType}
                onValueChange={(value) =>
                  setValue("type", value as "TANGIBLE" | "INTANGIBLE")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TANGIBLE">유형 자산</SelectItem>
                  <SelectItem value="INTANGIBLE">무형 자산</SelectItem>
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-sm text-red-600">{errors.type.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">카테고리 *</Label>
            <Select
              value={watch("category")}
              onValueChange={(value) => setValue("category", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="카테고리 선택" />
              </SelectTrigger>
              <SelectContent>
                {ASSET_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-red-600">{errors.category.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="acquisitionPrice">취득가액 (원) *</Label>
              <Input
                id="acquisitionPrice"
                type="number"
                {...register("acquisitionPrice")}
                placeholder="2000000"
              />
              {errors.acquisitionPrice && (
                <p className="text-sm text-red-600">
                  {errors.acquisitionPrice.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="purchaseDate">구매일 *</Label>
              <Input
                id="purchaseDate"
                type="date"
                {...register("purchaseDate")}
              />
              {errors.purchaseDate && (
                <p className="text-sm text-red-600">
                  {errors.purchaseDate.message}
                </p>
              )}
            </div>
          </div>

          {assetType === "TANGIBLE" && (
            <div className="space-y-2">
              <Label htmlFor="usefulLife">내용연수 (년)</Label>
              <Input
                id="usefulLife"
                type="number"
                {...register("usefulLife")}
                placeholder="5"
              />
              {errors.usefulLife && (
                <p className="text-sm text-red-600">
                  {errors.usefulLife.message}
                </p>
              )}
              <p className="text-sm text-gray-500">
                감가상각 계산을 위해 사용됩니다.
              </p>
            </div>
          )}

          {assetType === "INTANGIBLE" && (
            <div className="space-y-2">
              <Label htmlFor="expiryDate">만료일</Label>
              <Input
                id="expiryDate"
                type="date"
                {...register("expiryDate")}
              />
              {errors.expiryDate && (
                <p className="text-sm text-red-600">
                  {errors.expiryDate.message}
                </p>
              )}
              <p className="text-sm text-gray-500">
                도메인 또는 구독 만료일을 입력하세요.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="assignedTo">할당 대상</Label>
            <Select
              value={watch("assignedTo") || ""}
              onValueChange={(value) =>
                setValue("assignedTo", value || undefined)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="선택 안함" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">선택 안함</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
              {isSubmitting ? "저장 중..." : asset ? "수정" : "등록"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
