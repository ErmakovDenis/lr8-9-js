import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProfileTab } from "../components/ProfileTab";
import { SecurityTab } from "../components/SecurityTab";
import { clearFeedback, logout } from "../store/authSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

type TabId = "profile" | "security";

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [tab, setTab] = useState<TabId>("profile");

  useEffect(() => {
    dispatch(clearFeedback());
  }, [dispatch, tab]);

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <Link to="/" className="back-link">
            На главную
          </Link>
          <p className="dashboard-user">
            {user?.name} · {user?.email}
          </p>
        </div>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            void dispatch(logout());
          }}
        >
          Выйти
        </button>
      </header>

      <nav className="tabs" aria-label="Разделы кабинета">
        <button
          type="button"
          className={tab === "profile" ? "tab tab--active" : "tab"}
          onClick={() => setTab("profile")}
        >
          Общие данные
        </button>
        <button
          type="button"
          className={tab === "security" ? "tab tab--active" : "tab"}
          onClick={() => setTab("security")}
        >
          Безопасность
        </button>
      </nav>

      <main className="dashboard-main">
        {tab === "profile" ? <ProfileTab /> : <SecurityTab />}
      </main>
    </div>
  );
}
