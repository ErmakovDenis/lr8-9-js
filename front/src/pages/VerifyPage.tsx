import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { Feedback } from "../components/Feedback";
import { VERIFICATION_CODE } from "../lib/api";
import { validateCode } from "../lib/validators";
import { clearFeedback, verify } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

export function VerifyPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const pendingUser = useAppSelector((state) => state.auth.pendingUser);
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const message = useAppSelector((state) => state.auth.message);

  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(clearFeedback());
  }, [dispatch]);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!pendingUser) {
    return <Navigate to="/register" replace />;
  }

  const channelLabel =
    pendingUser.verificationChannel === "phone" ? "телефон" : "email";
  const destination =
    pendingUser.verificationChannel === "phone"
      ? pendingUser.phone
      : pendingUser.email;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    dispatch(clearFeedback());

    const codeError = validateCode(code);
    if (codeError) {
      setLocalError(codeError);
      return;
    }

    setLocalError(null);
    const result = await dispatch(verify(code.trim()));
    if (verify.fulfilled.match(result)) {
      navigate("/dashboard", { replace: true });
    }
  }

  return (
    <AuthShell
      title="Подтверждение"
      subtitle={`Код отправлен на ${channelLabel}: ${destination}`}
    >
      <p className="hint">
        Код подтверждения: <code>{VERIFICATION_CODE}</code>
      </p>
      <Feedback error={localError ?? error} message={message} />
      <form className="form" onSubmit={onSubmit}>
        <label>
          Код из 6 цифр
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
          />
        </label>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Проверка…" : "Подтвердить"}
        </button>
      </form>
      <p className="auth-switch">
        Не тот аккаунт? <Link to="/register">Регистрация заново</Link>
      </p>
    </AuthShell>
  );
}
