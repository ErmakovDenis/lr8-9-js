import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { Feedback } from "../components/Feedback";
import { validateEmail } from "../lib/validators";
import { clearFeedback, login } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const pendingUser = useAppSelector((state) => state.auth.pendingUser);
  const user = useAppSelector((state) => state.auth.user);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(clearFeedback());
  }, [dispatch]);

  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (
      pendingUser &&
      error?.includes("не подтверждён")
    ) {
      navigate("/verify");
    }
  }, [pendingUser, error, navigate]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    dispatch(clearFeedback());

    const emailError = validateEmail(email);
    if (emailError) {
      setLocalError(emailError);
      return;
    }
    if (!password) {
      setLocalError("Укажите пароль");
      return;
    }

    setLocalError(null);
    const result = await dispatch(
      login({ email: email.trim(), password }),
    );
    if (login.fulfilled.match(result)) {
      navigate("/dashboard", { replace: true });
    }
  }

  return (
    <AuthShell title="Вход" subtitle="Войдите в кабинет.">
      <Feedback error={localError ?? error} />
      <form className="form" onSubmit={onSubmit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Вход…" : "Войти"}
        </button>
      </form>
      <p className="auth-switch">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </AuthShell>
  );
}
