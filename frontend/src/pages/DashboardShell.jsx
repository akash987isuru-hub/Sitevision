import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

function DashboardShell({ title, description, children }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("sitevision_user") || "null");

  const handleLogout = () => {
    localStorage.removeItem("sitevision_token");
    localStorage.removeItem("sitevision_user");
    navigate("/signup");
  };

  return (
    <main className="min-h-screen bg-[#0B0F14] p-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-amber-400">
              SiteVision Dashboard
            </p>

            <h1 className="text-4xl font-extrabold">{title}</h1>

            <p className="mt-2 text-slate-400">{description}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <p className="text-sm text-slate-400">Logged in user</p>
            <h2 className="mt-2 text-2xl font-bold">
              {user?.fullName || user?.name || "Unknown User"}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <p className="text-sm text-slate-400">Email</p>
            <h2 className="mt-2 break-all text-lg font-bold">
              {user?.email || "Not available"}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <p className="text-sm text-slate-400">Role</p>
            <h2 className="mt-2 text-lg font-bold capitalize">
              {(user?.role || "guest").replaceAll("_", " ")}
            </h2>
          </div>
        </div>

        {children && <div className="mt-8">{children}</div>}
      </div>
    </main>
  );
}

export default DashboardShell;