export type VerificationChannel = "email" | "phone";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  verificationChannel: VerificationChannel;
  createdAt: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  phone: string;
  password: string;
  verificationChannel: VerificationChannel;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type VerifyInput = {
  email: string;
  code: string;
};

export type ProfileUpdateInput = {
  name: string;
  email: string;
  phone: string;
};

export type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
};
