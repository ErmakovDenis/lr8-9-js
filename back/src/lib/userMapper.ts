import type { User } from "@prisma/client";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  verificationChannel: "email" | "phone";
  createdAt: string;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    verified: user.verified,
    verificationChannel: user.verificationChannel,
    createdAt: user.createdAt.toISOString(),
  };
}
