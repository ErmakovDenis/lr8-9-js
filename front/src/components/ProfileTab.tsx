import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  normalizePhone,
  validateEmail,
  validateName,
  validatePhone,
} from "../lib/validators";
import { clearFeedback, updateProfile } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { Feedback } from "./Feedback";

export function ProfileTab() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const message = useAppSelector((state) => state.auth.message);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
  }, [user]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    dispatch(clearFeedback());

    const nameError = validateName(name);
    const emailError = validateEmail(email);
    const phoneError = validatePhone(phone);
    const firstError = nameError ?? emailError ?? phoneError;
    if (firstError) {
      setLocalError(firstError);
      return;
    }

    setLocalError(null);
    await dispatch(
      updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: normalizePhone(phone),
      }),
    );
  }

  return (
    <section className="tab-panel">
      <h2>Общие данные</h2>
      <p className="tab-lead">Имя, контакты и идентификатор аккаунта.</p>
      <Feedback error={localError ?? error} message={message} />
      <form className="form" onSubmit={onSubmit}>
        <label>
          Имя
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        <label>
          Телефон
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="+7…"
          />
        </label>
        <dl className="meta-list">
          <div>
            <dt>ID</dt>
            <dd>{user?.id}</dd>
          </div>
          <div>
            <dt>Создан</dt>
            <dd>
              {user
                ? new Date(user.createdAt).toLocaleString("ru-RU")
                : "—"}
            </dd>
          </div>
        </dl>
        <button type="submit" className="btn btn--primary" disabled={status === "loading"}>
          {status === "loading" ? "Сохранение…" : "Сохранить"}
        </button>
      </form>
    </section>
  );
}
