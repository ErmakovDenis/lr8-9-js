import {
  readSession,
  writePendingUser,
  writeSession,
} from "./session";
import type {
  LoginInput,
  PasswordChangeInput,
  ProfileUpdateInput,
  RegisterInput,
  User,
  VerifyInput,
} from "../types/user";

export const VERIFICATION_CODE = "111111";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(
  /\/$/,
  "",
) || "http://localhost:3000";

export class ApiError extends Error {
  status: number;
  pendingUser?: User;

  constructor(message: string, status: number, pendingUser?: User) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.pendingUser = pendingUser;
  }
}

type ErrorBody = {
  error?: string;
  pendingUser?: User;
};

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = readSession()?.token;
    if (!token) {
      throw new ApiError("Нужна авторизация", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError("Бэкенд недоступен. Проверьте, что users-back запущен.", 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = (await response.json().catch(() => ({}))) as T & ErrorBody;

  if (!response.ok) {
    throw new ApiError(
      data.error ?? "Ошибка запроса",
      response.status,
      data.pendingUser,
    );
  }

  return data;
}

export async function register(input: RegisterInput): Promise<{
  user: User;
  message: string;
}> {
  const data = await request<{ user: User; message: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  writeSession(null);
  writePendingUser(data.user);
  return data;
}

export async function verify(
  input: VerifyInput,
): Promise<{ token: string; user: User }> {
  const data = await request<{ token: string; user: User }>("/auth/verify", {
    method: "POST",
    body: JSON.stringify(input),
  });
  writePendingUser(null);
  writeSession({ token: data.token, user: data.user });
  return data;
}

export async function login(
  input: LoginInput,
): Promise<{ token: string; user: User }> {
  try {
    const data = await request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
    writePendingUser(null);
    writeSession({ token: data.token, user: data.user });
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.pendingUser) {
      writePendingUser(error.pendingUser);
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  try {
    if (readSession()?.token) {
      await request<void>("/auth/logout", { method: "POST" }, true);
    }
  } catch {
    // клиент всё равно чистит сессию
  } finally {
    writeSession(null);
  }
}

export async function fetchMe(): Promise<User> {
  const data = await request<{ user: User }>("/auth/me", {}, true);
  const session = readSession();
  if (session) {
    writeSession({ token: session.token, user: data.user });
  }
  return data.user;
}

export async function updateProfile(input: ProfileUpdateInput): Promise<User> {
  const data = await request<{ user: User }>(
    "/users/me",
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    true,
  );
  const session = readSession();
  if (session) {
    writeSession({ token: session.token, user: data.user });
  }
  return data.user;
}

export async function changePassword(
  input: PasswordChangeInput,
): Promise<void> {
  await request<{ message: string }>(
    "/users/me/password",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    true,
  );
}
