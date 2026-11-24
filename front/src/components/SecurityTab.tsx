import { useState } from "react";
import type { FormEvent } from "react";
import { validatePassword } from "../lib/validators";
import { changePassword, clearFeedback } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { Feedback } from "./Feedback";

export function SecurityTab() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const message = useAppSelector((state) => state.auth.message);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    dispatch(clearFeedback());

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setLocalError(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError("Пароли не совпадают");
      return;
    }
    if (!currentPassword) {
      setLocalError("Укажите текущий пароль");
      return;
    }

    setLocalError(null);
    const result = await dispatch(
      changePassword({ currentPassword, newPassword }),
    );
    if (changePassword.fulfilled.match(result)) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  return (
    <section className="tab-panel">
      <h2>Безопасность</h2>
      <p className="tab-lead">Смена пароля и статус подтверждения.</p>
      <Feedback error={localError ?? error} message={message} />

      <div className="security-status">
        <p>
          Подтверждение:{" "}
          <strong>{user?.verified ? "выполнено" : "не выполнено"}</strong>
        </p>
        <p>
          Канал при регистрации:{" "}
          <strong>
            {user?.verificationChannel === "phone" ? "телефон" : "email"}
          </strong>
        </p>
      </div>

      <form className="form" onSubmit={onSubmit}>
        <label>
          Текущий пароль
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        <label>
          Новый пароль
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        <label>
          Повтор нового пароля
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        <button type="submit" className="btn btn--primary" disabled={status === "loading"}>
          {status === "loading" ? "Обновление…" : "Сменить пароль"}
        </button>
      </form>
    </section>
  );
}
