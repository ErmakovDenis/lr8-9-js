import {
  readSession,
  writePendingUser,
  writeSession,
  type StoredSession,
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

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

type AuthResponse = AuthTokens & { user: User };

let refreshInFlight: Promise<StoredSession | null> | null = null;

async function refreshSession(): Promise<StoredSession | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const session = readSession();
    if (!session?.refreshToken) return null;

    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      if (!response.ok) {
        writeSession(null);
        return null;
      }
      const data = (await response.json()) as AuthTokens;
      const next: StoredSession = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: session.user,
      };
      writeSession(next);
      return next;
    } catch {
      writeSession(null);
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
  retried = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = readSession()?.accessToken;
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

  if (response.status === 401 && auth && !retried && path !== "/auth/refresh") {
    const renewed = await refreshSession();
    if (renewed) {
      return request<T>(path, options, auth, true);
    }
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

function persistAuth(data: AuthResponse): AuthResponse {
  writePendingUser(null);
  writeSession({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    user: data.user,
  });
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

export async function verify(input: VerifyInput): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/auth/verify", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return persistAuth(data);
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  try {
    const data = await request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return persistAuth(data);
  } catch (error) {
    if (error instanceof ApiError && error.pendingUser) {
      writePendingUser(error.pendingUser);
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  const session = readSession();
  try {
    if (session?.accessToken) {
      await request<void>(
        "/auth/logout",
        {
          method: "POST",
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        },
        true,
      );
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
    writeSession({ ...session, user: data.user });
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
    writeSession({ ...session, user: data.user });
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
