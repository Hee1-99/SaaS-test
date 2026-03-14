import { z } from "zod";

// Asset Registration Schema
export const AssetRegistrationSchema = z.object({
  name: z.string().min(2, "자산 이름을 입력해주세요."),
  type: z.enum(["TANGIBLE", "INTANGIBLE"], {
    required_error: "자산 유형을 선택해주세요.",
  }),
  category: z.string().min(1, "카테고리를 선택해주세요."),
  acquisitionPrice: z.coerce
    .number({ invalid_type_error: "숫자를 입력해주세요." })
    .nonnegative("가격은 0 이상이어야 합니다."),
  purchaseDate: z.string().min(1, "구매일을 입력해주세요."),
  usefulLife: z.coerce
    .number()
    .int()
    .positive("내용연수는 1년 이상이어야 합니다.")
    .optional(),
  expiryDate: z.string().optional(),
  assignedTo: z.string().optional(),
});

export type AssetRegistrationInput = z.infer<typeof AssetRegistrationSchema>;

// Ticket Creation Schema
export const TicketSchema = z.object({
  type: z.enum(["REQUEST", "REPAIR", "RETURN"], {
    required_error: "요청 유형을 선택해주세요.",
  }),
  assetId: z.string().min(1, "자산을 선택해주세요."),
  description: z.string().min(10, "상세 내용을 10자 이상 입력해주세요."),
});

export type TicketInput = z.infer<typeof TicketSchema>;

// Company Registration Schema
export const CompanyRegistrationSchema = z.object({
  name: z.string().min(2, "회사명을 입력해주세요."),
  plan: z.enum(["FREE", "PRO", "ENTERPRISE"]).default("FREE"),
});

export type CompanyRegistrationInput = z.infer<
  typeof CompanyRegistrationSchema
>;

// User Registration Schema
export const UserRegistrationSchema = z.object({
  email: z.string().email("올바른 이메일 주소를 입력해주세요."),
  name: z.string().min(2, "이름을 입력해주세요."),
  role: z.enum(["SUPER_ADMIN", "MANAGER", "MEMBER"]).default("MEMBER"),
});

export type UserRegistrationInput = z.infer<typeof UserRegistrationSchema>;

// Ticket Approval Schema
export const TicketApprovalSchema = z.object({
  ticketId: z.string(),
  status: z.enum(["APPROVED", "REJECTED"]),
  managerNote: z.string().optional(),
});

export type TicketApprovalInput = z.infer<typeof TicketApprovalSchema>;
