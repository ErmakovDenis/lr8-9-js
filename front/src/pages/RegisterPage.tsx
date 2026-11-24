import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { Feedback } from "../components/Feedback";
import {
  normalizePhone,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from "../lib/validators";
import { clearFeedback, register } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import type { VerificationChannel } from "../types/user";

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const message = useAppSelector((state) => state.auth.message);
  const user = useAppSelector((state) => state.auth.user);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [channel, setChannel] = useState<VerificationChannel>("email");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(clearFeedback());
  }, [dispatch]);

  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    dispatch(clearFeedback());

    const firstError =
      validateName(name) ??
      validateEmail(email) ??
      validatePhone(phone) ??
      validatePassword(password);

    if (firstError) {
      setLocalError(firstError);
      return;
    }

    setLocalError(null);
    const result = await dispatch(
      register({
        name: name.trim(),
        email: email.trim(),
        phone: normalizePhone(phone),
        password,
        verificationChannel: channel,
      }),
    );

    if (register.fulfilled.match(result)) {
      navigate("/verify");
    }
  }

  return (
    <AuthShell
      title="Регистрация"
      subtitle="Создайте аккаунт и подтвердите email или телефон."
    >
      <Feedback error={localError ?? error} message={message} />
      <form className="form" onSubmit={onSubmit}>
        <label>
          Имя
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        </label>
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
          Телефон
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="+7 900 000-00-00"
            required
          />
        </label>
        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </label>

        <fieldset className="channel-fieldset">
          <legend>Куда отправить код</legend>
          <div className="channel-options">
            <label className="radio">
              <input
                type="radio"
                name="channel"
                checked={channel === "email"}
                onChange={() => setChannel("email")}
              />
              Email
            </label>
            <label className="radio">
              <input
                type="radio"
                name="channel"
                checked={channel === "phone"}
                onChange={() => setChannel("phone")}
              />
              Телефон
            </label>
          </div>
        </fieldset>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Создание…" : "Зарегистрироваться"}
        </button>
      </form>
      <p className="auth-switch">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </AuthShell>
  );
}
