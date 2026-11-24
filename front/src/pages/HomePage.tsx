import { Link } from "react-router-dom";
import { useAppSelector } from "../store/hooks";

export function HomePage() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <div className="home-page">
      <main className="home-hero">
        <h1>Управление аккаунтом</h1>
        <p>Регистрация, вход и настройки профиля.</p>
        <div className="home-actions">
          <Link className="btn btn--primary" to="/register">
            Создать аккаунт
          </Link>
          <Link
            className="btn btn--ghost"
            to={user ? "/dashboard" : "/login"}
          >
            Личный кабинет
          </Link>
        </div>
      </main>
    </div>
  );
}
