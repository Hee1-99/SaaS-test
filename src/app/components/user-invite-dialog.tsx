import { useState } from "react";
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
  UserRegistrationSchema,
  UserRegistrationInput,
} from "../lib/validations";
import { getCurrentUser } from "../lib/auth";
import { saveUser, getUserByEmail } from "../lib/storage";
import { generateId } from "../lib/utils";
import { User } from "../lib/types";
import { toast } from "sonner";
import { Mail } from "lucide-react";

interface UserInviteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UserInviteDialog({
  open,
  onOpenChange,
  onSuccess,
}: UserInviteDialogProps) {
  const currentUser = getCurrentUser();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserRegistrationInput>({
    resolver: zodResolver(UserRegistrationSchema),
    defaultValues: {
      role: "MEMBER",
    },
  });

  const onSubmit = async (data: UserRegistrationInput) => {
    if (!currentUser) return;

    setIsSubmitting(true);
    try {
      const existingUser = await getUserByEmail(data.email);
      if (existingUser) {
        toast.error("이미 등록된 이메일입니다.");
        return;
      }

      const newUser: User = {
        id: generateId(),
        companyId: currentUser.company.id,
        email: data.email,
        name: data.name,
        role: data.role,
        createdAt: new Date().toISOString(),
      };

      await saveUser(newUser);

      toast.success(
        `${data.name}님을 초대했습니다. 초대 이메일이 전송되었습니다.`
      );

      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (e) {
      console.error(e);
      toast.error("초대에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>사용자 초대</DialogTitle>
          <DialogDescription>
            새로운 사용자를 회사에 초대하세요
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">이메일 *</Label>
            <Input
              id="email"
              type="email"
              {...register("email")}
              placeholder="user@example.com"
            />
            {errors.email && (
              <p className="text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">이름 *</Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="홍길동"
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">역할 *</Label>
            <Select
              value={watch("role")}
              onValueChange={(value) =>
                setValue(
                  "role",
                  value as "SUPER_ADMIN" | "MANAGER" | "MEMBER"
                )
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MEMBER">멤버</SelectItem>
                <SelectItem value="MANAGER">매니저</SelectItem>
                <SelectItem value="SUPER_ADMIN">슈퍼 어드민</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-600">{errors.role.message}</p>
            )}
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-start gap-2">
              <Mail className="w-4 h-4 mt-0.5 text-blue-600" />
              <div className="text-sm text-blue-800">
                <p className="font-medium">초대 이메일이 전송됩니다</p>
                <p className="mt-1">
                  사용자는 이메일의 링크를 통해 가입할 수 있습니다.
                </p>
              </div>
            </div>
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
              {isSubmitting ? "초대 중..." : "초대"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
