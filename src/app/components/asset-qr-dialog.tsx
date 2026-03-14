import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { getAssetById } from "../lib/storage";
import { Download } from "lucide-react";

interface AssetQRDialogProps {
  assetId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssetQRDialog({
  assetId,
  open,
  onOpenChange,
}: AssetQRDialogProps) {
  const [asset, setAsset] = useState<Awaited<ReturnType<typeof getAssetById>>>(null);

  useEffect(() => {
    if (!open || !assetId) return;
    getAssetById(assetId).then(setAsset);
  }, [open, assetId]);

  const handleDownload = () => {
    if (!asset?.qrCode) return;

    const link = document.createElement("a");
    link.download = `${asset.name}-QR-${asset.id}.png`;
    link.href = asset.qrCode;
    link.click();
  };

  if (!asset) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>QR 코드</DialogTitle>
          <DialogDescription>{asset.name}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {asset.qrCode ? (
            <>
              <div className="flex justify-center p-6 bg-gray-50 rounded-lg">
                <img
                  src={asset.qrCode}
                  alt={`QR Code for ${asset.name}`}
                  className="w-64 h-64"
                />
              </div>

              <div className="text-sm text-gray-600 text-center">
                <p>이 QR 코드를 스캔하면 자산 상세 페이지로 이동합니다.</p>
                <p className="mt-1 text-xs text-gray-500">
                  자산 ID: {asset.id}
                </p>
              </div>

              <Button onClick={handleDownload} className="w-full">
                <Download className="w-4 h-4 mr-2" />
                QR 코드 다운로드
              </Button>
            </>
          ) : (
            <div className="py-8 text-center text-gray-500">
              QR 코드가 생성되지 않았습니다.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
