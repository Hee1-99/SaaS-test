import { useState, useEffect } from "react";
import { Button } from "../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { getCurrentUser } from "../lib/auth";
import { getUsers } from "../lib/storage";
import { formatDate } from "../lib/utils";
import { Plus } from "lucide-react";
import { UserInviteDialog } from "../components/user-invite-dialog";
import type { User } from "../lib/types";

export function UsersPage() {
  const currentUser = getCurrentUser();
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const refetch = () => setRefresh((r) => r + 1);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    getUsers(currentUser.company.id).then((u) => {
      if (!cancelled) setUsers(u);
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentUser?.company.id, refresh]);

  if (!currentUser) return null;

  const { company, user } = currentUser;

  const canInvite = user.role === "SUPER_ADMIN";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  const getRoleBadge = (role: string) => {
    const variants: Record<string, string> = {
      SUPER_ADMIN: "bg-purple-100 text-purple-800",
      MANAGER: "bg-blue-100 text-blue-800",
      MEMBER: "bg-gray-100 text-gray-800",
    };

    const labels: Record<string, string> = {
      SUPER_ADMIN: "슈퍼 어드민",
      MANAGER: "매니저",
      MEMBER: "멤버",
    };

    return (
      <Badge className={variants[role]} variant="secondary">
        {labels[role] || role}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">사용자</h1>
          <p className="text-gray-500 mt-1">
            회사 사용자를 관리하세요
          </p>
        </div>
        {canInvite && (
          <Button onClick={() => setIsInviteDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            사용자 초대
          </Button>
        )}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>사용자</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>역할</TableHead>
              <TableHead>가입일</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">
                  <p className="text-gray-500">등록된 사용자가 없습니다.</p>
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {u.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{u.name}</p>
                        {u.id === user.id && (
                          <p className="text-xs text-gray-500">(나)</p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{getRoleBadge(u.role)}</TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Invite Dialog */}
      {canInvite && (
        <UserInviteDialog
          open={isInviteDialogOpen}
          onOpenChange={setIsInviteDialogOpen}
          onSuccess={refetch}
        />
      )}
    </div>
  );
}
