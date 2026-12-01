import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as api from "../lib/api";
import { readPendingUser, readSession, writeSession } from "../lib/session";
import type {
  LoginInput,
  PasswordChangeInput,
  ProfileUpdateInput,
  RegisterInput,
  User,
} from "../types/user";

type AuthState = {
  user: User | null;
  pendingUser: User | null;
  accessToken: string | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  message: string | null;
};

const boot = readSession();
const pending = readPendingUser();

const initialState: AuthState = {
  user: boot?.user ?? null,
  pendingUser: pending,
  accessToken: boot?.accessToken ?? null,
  status: "idle",
  error: null,
  message: null,
};

export const register = createAsyncThunk(
  "auth/register",
  async (input: RegisterInput, { rejectWithValue }) => {
    try {
      return await api.register(input);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Ошибка регистрации",
      );
    }
  },
);

export const verify = createAsyncThunk(
  "auth/verify",
  async (code: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const email = state.auth.pendingUser?.email;
      if (!email) {
        return rejectWithValue("Нет ожидающего подтверждения аккаунта");
      }
      return await api.verify({ email, code });
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Ошибка подтверждения",
      );
    }
  },
);

export const login = createAsyncThunk(
  "auth/login",
  async (input: LoginInput, { rejectWithValue }) => {
    try {
      return await api.login(input);
    } catch (error) {
      if (error instanceof api.ApiError && error.pendingUser) {
        return rejectWithValue({
          message: error.message,
          pendingUser: error.pendingUser,
        });
      }
      return rejectWithValue({
        message: error instanceof Error ? error.message : "Ошибка входа",
      });
    }
  },
);

export const logout = createAsyncThunk("auth/logout", async () => {
  await api.logout();
});

export const restoreSession = createAsyncThunk(
  "auth/restoreSession",
  async (_, { rejectWithValue }) => {
    try {
      if (!readSession()?.accessToken) {
        return null;
      }
      return await api.fetchMe();
    } catch (error) {
      writeSession(null);
      return rejectWithValue(
        error instanceof Error ? error.message : "Сессия истекла",
      );
    }
  },
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (input: ProfileUpdateInput, { rejectWithValue }) => {
    try {
      return await api.updateProfile(input);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Не удалось сохранить профиль",
      );
    }
  },
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (input: PasswordChangeInput, { rejectWithValue }) => {
    try {
      await api.changePassword(input);
      return "Пароль обновлён";
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Не удалось сменить пароль",
      );
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearFeedback(state) {
      state.error = null;
      state.message = null;
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.pendingUser = action.payload.user;
        state.message = action.payload.message;
        state.user = null;
        state.accessToken = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = "failed";
        state.error = String(action.payload ?? "Ошибка регистрации");
      })
      .addCase(verify.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(verify.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.pendingUser = null;
        state.message = "Аккаунт подтверждён";
      })
      .addCase(verify.rejected, (state, action) => {
        state.status = "failed";
        state.error = String(action.payload ?? "Ошибка подтверждения");
      })
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.pendingUser = null;
        state.message = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        const payload = action.payload as
          | { message?: string; pendingUser?: User }
          | undefined;
        state.error = payload?.message ?? "Ошибка входа";
        if (payload?.pendingUser) {
          state.pendingUser = payload.pendingUser;
        }
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.status = "idle";
        state.error = null;
        state.message = null;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = action.payload;
          state.accessToken = readSession()?.accessToken ?? state.accessToken;
        }
      })
      .addCase(restoreSession.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
      })
      .addCase(updateProfile.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.message = "Профиль сохранён";
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.status = "failed";
        state.error = String(action.payload ?? "Ошибка сохранения");
      })
      .addCase(changePassword.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.message = action.payload;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.status = "failed";
        state.error = String(action.payload ?? "Ошибка смены пароля");
      });
  },
});

export const { clearFeedback } = authSlice.actions;
export default authSlice.reducer;
