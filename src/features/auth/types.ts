import type { UserRole } from "@/types/database";

export type AuthUserProfile = {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  isActive: boolean;
};

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
  fieldErrors?: Record<string, string>;
};

export const INITIAL_AUTH_ACTION_STATE: AuthActionState = {
  status: "idle",
  message: null,
};
