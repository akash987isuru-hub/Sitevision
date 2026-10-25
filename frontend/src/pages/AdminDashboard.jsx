import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Building2,
  CloudSun,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCcw,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  Users,
  AlertCircle,
  CheckCircle,
  Clock,
  Send,
  X,
  Hammer,
  FileText,
  MapPin,
  Calendar,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const moduleInfo = {
  dashboard: [
    "Project Dashboard",
    "Live overview of your platform system workspace and user credentials.",
  ],
  users: [
    "Users Directory",
    "Filter, inspect, and manage system user accounts, roles, and platform permissions.",
  ],
  projects: [
    "Platform Projects",
    "Inspect all construction projects across companies, client details, budgets, and stage progress.",
  ],
  revenue: [
    "System Revenue",
    "Track global system revenue, transaction summaries, and financial records.",
  ],
  issues: [
    "Support Issues",
    "Review reported platform problems, reply to users, and update issue resolution statuses.",
  ],
};

const weatherCodes = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Fog",
  51: "Light Drizzle",
  53: "Drizzle",
  55: "Heavy Drizzle",
  61: "Light Rain",
  63: "Rain",
  65: "Heavy Rain",
  80: "Rain Showers",
  81: "Rain Showers",
  82: "Heavy Showers",
  95: "Thunderstorm",
};

const formatFullCurrency = (value) => `LKR ${Number(value || 0).toLocaleString()}`;

function getTodayLabel(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function AdminDashboard() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [issues, setIssues] = useState([]);
  const [projects, setProjects] = useState([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [activeModule, setActiveModule] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  // Default tab changed to construction_company
  const [roleFilter, setRoleFilter] = useState("construction_company");
  const [activeModal, setActiveModal] = useState(null);
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);

  const fetchAdminData = async () => {
    try {
      setIsLoadingDashboard(true);
      setDashboardError("");

      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");

      if (!token) {
        navigate("/login");
        return;
      }

      const [usersRes, issuesRes, projectsRes] = await Promise.all([
        fetch("http://localhost:5000/api/admin/users", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:5000/api/admin/issues", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ ok: false })),
        fetch("http://localhost:5000/api/admin/all-projects", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ ok: false })),
      ]);

      const usersData = await usersRes.json();
      if (usersData.success) setUsers(usersData.data || []);

      if (issuesRes.ok) {
        const issuesData = await issuesRes.json();
        if (issuesData.success) setIssues(issuesData.data || []);
      }

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json();
        if (projectsData.success) setProjects(projectsData.data || []);
      }
    } catch (err) {
      setDashboardError(err.message || "Failed to connect to database");
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch(
        `http://localhost:5000/api/admin/users/${userId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      if (data.success) {
        setUsers((prev) => prev.filter((user) => user.id !== userId));
      } else {
        alert(data.message || "Failed to delete user");
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateIssue = async (issueId, newStatus, replyText) => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch(
        `http://localhost:5000/api/admin/issues/${issueId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus, admin_reply: replyText }),
        },
      );
      const data = await res.json();
      if (data.success) {
        alert("Issue updated successfully!");
        fetchAdminData();
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const companiesCount = useMemo(
    () => users.filter((u) => u.role === "construction_company").length,
    [users],
  );
  const suppliersCount = useMemo(
    () => users.filter((u) => u.role === "supplier").length,
    [users],
  );
  const supervisorsCount = useMemo(
    () => users.filter((u) => u.role === "supervisor").length,
    [users],
  );
  const pendingIssuesCount = useMemo(
    () => issues.filter((i) => i.status !== "Solved").length,
    [issues],
  );

  const filteredUsers = useMemo(() => {
    const keyword = searchTerm.toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        (user.full_name || user.fullName || "")
          .toLowerCase()
          .includes(keyword) ||
        (user.email || "").toLowerCase().includes(keyword) ||
        (user.company_name || "").toLowerCase().includes(keyword);

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const sidebarItems = [
    ["dashboard", "Project Dashboard", LayoutDashboard],
    ["users", "Users Directory", Users],
    ["projects", "Platform Projects", Hammer],
    ["revenue", "System Revenue", CreditCard],
    ["issues", "Support Issues", AlertCircle],
  ];

  const stats = [
    [
      "Total Users",
      users.length,
      "All registered accounts",
      Users,
      "DB",
      () => setActiveModule("users"),
    ],
    [
      "Platform Projects",
      projects.length,
      "Active construction projects",
      Hammer,
      "A to Z",
      () => setActiveModule("projects"),
    ],
    [
      "Companies",
      companiesCount,
      "Construction firms",
      Building2,
      "DB",
      () => setActiveModule("users"),
    ],
    [
      "Suppliers",
      suppliersCount,
      "Hardware stores",
      Store,
      "DB",
      () => setActiveModule("users"),
    ],
    [
      "Support Issues",
      pendingIssuesCount,
      "Pending user problems",
      AlertCircle,
      "Action",
      () => setActiveModule("issues"),
    ],
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("sitevision_token");
    localStorage.removeItem("sitevision_user");
    navigate("/login");
  };

  const [moduleTitle, moduleDescription] =
    moduleInfo[activeModule] || moduleInfo.dashboard;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#070A0F] px-3 py-4 text-white sm:px-4 sm:py-5 lg:px-5 lg:py-6">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="grid min-w-0 gap-4 lg:gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          {isSidebarOpen && (
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm xl:hidden"
            />
          )}

          <aside
            className={`${isSidebarOpen ? "flex" : "hidden"} fixed bottom-3 left-3 top-3 z-[80] w-[min(86vw,290px)] flex-col overflow-y-auto rounded-[2rem] border border-slate-800 bg-slate-950 p-4 shadow-2xl shadow-black/40 xl:static xl:flex xl:min-h-[calc(100vh-48px)] xl:w-auto xl:overflow-visible xl:bg-slate-950/70 xl:shadow-xl xl:shadow-black/20`}
          >
            <div className="mb-6 rounded-3xl border border-amber-500/20 bg-amber-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-black">
                  <ShieldCheck size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-extrabold text-white">SiteVision Admin</h2>
                  <p className="text-xs text-slate-400">Master Control</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-300 transition hover:border-amber-500 hover:text-amber-400 xl:hidden"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <nav className="space-y-2">
              {sidebarItems.map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveModule(id);
                    setIsSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${
                    activeModule === id
                      ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                      : "text-slate-300 hover:bg-slate-900 hover:text-amber-400"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                  {id === "issues" && pendingIssuesCount > 0 && (
                    <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] text-white">
                      {pendingIssuesCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-sm font-extrabold text-red-300 transition hover:border-red-400 hover:bg-red-500 hover:text-white"
            >
              <LogOut size={18} />
              Logout Workspace
            </button>

            <div className="mt-auto pt-6">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-500">Logged in as</p>
                <h3 className="mt-2 font-extrabold text-white">Administrator</h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Active Secure
                </p>
              </div>
            </div>
          </aside>

          <main className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
            <section className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-3 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-5">
              <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(true)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400 xl:hidden"
                    aria-label="Open navigation menu"
                  >
                    <Menu size={20} />
                  </button>

                  <div className="relative min-w-0 flex-1">
                  <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    placeholder="Search user name, email, company..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="w-full rounded-2xl border border-slate-800 bg-[#0B1120] py-3 pl-12 pr-4 text-sm text-white outline-none transition focus:border-amber-500"
                  />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={fetchAdminData}
                    className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <RefreshCcw size={17} /> Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal("notifications")}
                    className="relative rounded-2xl border border-slate-800 p-3 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <Bell size={19} />
                  </button>
                </div>
              </div>
            </section>

            <section className="relative overflow-hidden rounded-[1.5rem] border border-slate-800 p-5 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6 lg:p-7">
              <div className="absolute inset-0 bg-[#121B29]" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/55" />
              <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
              <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
              <div className="relative z-10">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-sm sm:tracking-[0.3em]">
                  {moduleTitle}
                </p>
                <h1 className="max-w-4xl text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl">
                  Good morning, Administrator 👋
                </h1>
                <p className="mt-3 max-w-3xl text-slate-400">
                  {moduleDescription}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <TodayBadge />
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
                    Live Data
                  </span>
                  <WeatherBadge />
                </div>
              </div>
            </section>

            {activeModule === "dashboard" && (
              <DashboardOverview
                stats={stats}
                isLoading={isLoadingDashboard}
                error={dashboardError}
              />
            )}

            {activeModule === "users" && (
              <UsersDirectoryPanel
                users={filteredUsers}
                projects={projects}
                roleFilter={roleFilter}
                setRoleFilter={setRoleFilter}
                isLoading={isLoadingDashboard}
                error={dashboardError}
                onDelete={handleDeleteUser}
                refresh={fetchAdminData}
              />
            )}

            {activeModule === "projects" && (
              <PlatformProjectsPanel
                projects={projects}
                isLoading={isLoadingDashboard}
                onInspectProject={(proj) => setSelectedProjectDetail(proj)}
                refresh={fetchAdminData}
              />
            )}

            {activeModule === "revenue" && (
              <RevenuePanel
                users={users}
                isLoading={isLoadingDashboard}
                refresh={fetchAdminData}
              />
            )}

            {activeModule === "issues" && (
              <SupportIssuesPanel
                issues={issues}
                isLoading={isLoadingDashboard}
                onUpdateIssue={handleUpdateIssue}
                refresh={fetchAdminData}
              />
            )}
          </main>
        </div>
      </div>

      {selectedProjectDetail && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedProjectDetail(null);
          }}
        >
          <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-[1.5rem] border border-slate-700 bg-[#070A0F] p-4 shadow-2xl sm:rounded-[2rem] sm:p-6">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                  A to Z Project Inspector
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">
                  {selectedProjectDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProjectDetail(null)}
                className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <X size={18} />
              </button>
            </div>

            {(() => {
              let stagesList = [];
              try {
                stagesList =
                  typeof selectedProjectDetail.suggested_project_stages === "string"
                    ? JSON.parse(selectedProjectDetail.suggested_project_stages)
                    : selectedProjectDetail.suggested_project_stages || [];
              } catch {
                stagesList = [];
              }

              if (!Array.isArray(stagesList) || stagesList.length === 0) {
                stagesList = [
                  "Site Clearing",
                  "Foundation",
                  "Boundary / Fence",
                  "Structure",
                  "Roofing",
                  "Plumbing & Electrical",
                  "Finishing",
                  "Final Inspection",
                ];
              }

              let stageProgress = {};
              try {
                const payload = selectedProjectDetail.latest_progress_payload;
                if (payload) {
                  const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
                  if (parsed?.stageProgress) {
                    stageProgress = parsed.stageProgress;
                  }
                }
              } catch {
                stageProgress = {};
              }

              const totalStages = stagesList.length;
              const sumProgress = stagesList.reduce((acc, name) => acc + Number(stageProgress[name] ?? 0), 0);
              const calculatedProgress = totalStages > 0 ? Math.round(sumProgress / totalStages) : Number(selectedProjectDetail.progress || 17);

              return (
                <div className="mt-6 space-y-6">
                  {/* Core Details Grid */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
                      <p className="text-xs text-slate-500">Client / Customer</p>
                      <p className="mt-1 font-bold text-white">
                        {selectedProjectDetail.client_name}
                      </p>
                      <p className="text-xs text-slate-400">{selectedProjectDetail.client_email || "No email"}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
                      <p className="text-xs text-slate-500">Construction Company</p>
                      <p className="mt-1 font-bold text-amber-400">
                        {selectedProjectDetail.company_name}
                      </p>
                    </div>
                  </div>

                  {/* Financials */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                      <p className="text-xs text-amber-400 font-bold uppercase">Total Budget</p>
                      <p className="mt-1 text-lg font-black text-white">LKR {Number(selectedProjectDetail.total_budget || 0).toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4">
                      <p className="text-xs text-blue-400 font-bold uppercase">Company Net Budget</p>
                      <p className="mt-1 text-lg font-black text-white">LKR {Number(selectedProjectDetail.company_net_budget || 0).toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4">
                      <p className="text-xs text-purple-400 font-bold uppercase">Admin Profit (5%)</p>
                      <p className="mt-1 text-lg font-black text-white">LKR {Number(selectedProjectDetail.admin_profit || 0).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Latest Site Labor Attendance Section */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                          👥
                        </span>
                        <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
                          Latest Site Labor Attendance
                        </h4>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date().toLocaleDateString("en-GB")}
                      </span>
                    </div>

                    {(() => {
                      let labor = selectedProjectDetail.latestLabor || selectedProjectDetail.labor || null;

                      if (!labor && selectedProjectDetail.latest_progress_payload) {
                        try {
                          const parsed =
                            typeof selectedProjectDetail.latest_progress_payload === "string"
                              ? JSON.parse(selectedProjectDetail.latest_progress_payload)
                              : selectedProjectDetail.latest_progress_payload;
                          if (parsed?.labor) labor = parsed.labor;
                        } catch {
                          labor = null;
                        }
                      }

                      if (!labor && (selectedProjectDetail.id || selectedProjectDetail.project_id || selectedProjectDetail.request_id)) {
                        try {
                          const targetId = selectedProjectDetail.id || selectedProjectDetail.project_id || selectedProjectDetail.request_id;
                          const cached =
                            localStorage.getItem(`sitevision_labor_proj_${targetId}`) ||
                            localStorage.getItem(`sitevision_labor_proj_${selectedProjectDetail.request_id}`);
                          if (cached) labor = JSON.parse(cached);
                        } catch {
                          labor = null;
                        }
                      }

                      const totalWorkers = Number(labor?.totalWorkers ?? selectedProjectDetail.totalWorkers ?? 0);
                      const presentWorkers = Number(labor?.presentWorkers ?? selectedProjectDetail.presentWorkers ?? 0);
                      const absentWorkers = Number(labor?.absentWorkers ?? selectedProjectDetail.absentWorkers ?? 0);
                      const overtimeHours = Number(labor?.overtimeHours ?? selectedProjectDetail.overtimeHours ?? 0);
                      const laborNote = labor?.note || labor?.laborNote || selectedProjectDetail.laborNote || "";

                      if (totalWorkers === 0 && presentWorkers === 0) {
                        return (
                          <p className="mt-4 text-xs text-slate-500">
                            No site labor attendance has been submitted by the supervisor yet today.
                          </p>
                        );
                      }

                      return (
                        <div className="mt-4 space-y-4">
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                              <p className="text-[11px] font-bold text-slate-400">Total Workforce</p>
                              <p className="mt-1 text-xl font-black text-white">{totalWorkers}</p>
                            </div>
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center">
                              <p className="text-[11px] font-bold text-emerald-300">Present on Site</p>
                              <p className="mt-1 text-xl font-black text-emerald-400">{presentWorkers}</p>
                            </div>
                            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center">
                              <p className="text-[11px] font-bold text-red-300">Absent</p>
                              <p className="mt-1 text-xl font-black text-red-400">{absentWorkers}</p>
                            </div>
                            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-center">
                              <p className="text-[11px] font-bold text-amber-300">Overtime</p>
                              <p className="mt-1 text-xl font-black text-amber-400">{overtimeHours} hrs</p>
                            </div>
                          </div>

                          {laborNote && (
                            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                              <p className="text-[11px] font-bold text-slate-400">Supervisor Remarks:</p>
                              <p className="mt-1 text-xs text-slate-300">{laborNote}</p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Overall Progress Bar matching Client Dashboard */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall Project Completion</span>
                      <span className="font-extrabold text-amber-400 text-sm">{calculatedProgress}%</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${Math.min(calculatedProgress, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Construction Stages Breakdown */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-extrabold uppercase tracking-wider text-amber-400">
                      Construction Stages Breakdown
                    </h4>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {stagesList.map((stageName, idx) => {
                        const percent = Number(stageProgress[stageName] ?? 0);
                        const isCompleted = percent === 100;
                        const isInProgress = percent > 0 && percent < 100;

                        return (
                          <div
                            key={stageName}
                            className={`rounded-2xl border p-5 transition ${
                              isCompleted
                                ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                                : isInProgress
                                  ? "border-amber-500/40 bg-amber-500/[0.08]"
                                  : "border-slate-800 bg-[#0B1120]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-400">
                                Stage {idx + 1}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                                  isCompleted
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : isInProgress
                                      ? "bg-amber-500/20 text-amber-300"
                                      : "bg-slate-800 text-slate-400"
                                }`}
                              >
                                {percent}%
                              </span>
                            </div>

                            <h4 className="mt-3 font-extrabold text-white text-base truncate" title={stageName}>
                              {stageName}
                            </h4>

                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isCompleted ? "bg-emerald-400" : "bg-amber-500"
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>

                            <p className="mt-3 text-xs text-slate-400">
                              {isCompleted
                                ? "Completed"
                                : isInProgress
                                  ? "In Progress"
                                  : "Pending"}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Site Specs & Location */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4">
                    <h4 className="font-extrabold text-white text-base">Site Specs & Details</h4>
                    <div className="grid gap-3 sm:grid-cols-3 text-sm">
                      <div>
                        <span className="text-slate-500 block">Project Type</span>
                        <span className="font-bold text-white">{selectedProjectDetail.project_type || selectedProjectDetail.type || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Site Size</span>
                        <span className="font-bold text-white">{selectedProjectDetail.site_size || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Floors</span>
                        <span className="font-bold text-white">{selectedProjectDetail.number_of_floors || "N/A"}</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm">
                      <span className="text-slate-400">Location: <strong className="text-white">{selectedProjectDetail.location}</strong></span>
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300 text-xs">Status: {selectedProjectDetail.status}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </main>
  );
}

function PlatformProjectsPanel({ projects, isLoading, onInspectProject, refresh }) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Platform Construction Projects</h2>
          <p className="mt-1 text-sm text-slate-400">A to Z details of all active and accepted client projects across companies.</p>
        </div>
        <button type="button" onClick={refresh} className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300">
          <RefreshCcw size={16} /> Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">Loading platform projects...</div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">No active platform projects found.</div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
         {projects.map((proj) => {
            const progressPercent = Number(proj.progress || 0);
            const isCompleted = progressPercent >= 100 || String(proj.status).toLowerCase().includes("complete");

            return (
              <div
                key={proj.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                  isCompleted
                    ? "border-emerald-500/50 bg-emerald-950/20 shadow-xl shadow-emerald-500/10 hover:border-emerald-400"
                    : "border-slate-800 bg-[#0B1120]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      Project #{proj.id}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        isCompleted
                          ? "border border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                          : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      }`}
                    >
                      {isCompleted ? "Completed" : proj.status || "Active"}
                    </span>
                  </div>

                  <h3 className="mt-2 text-xl font-extrabold text-white">{proj.title}</h3>
                  <p className="mt-1 text-sm font-semibold text-amber-300">
                    Firm: {proj.company_name || "Construction Firm"}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-400 border-t border-slate-800 pt-3">
                    <p>Client: <strong className="text-white">{proj.client_name || "Client"}</strong></p>
                    <p>Supervisor: <strong className="text-emerald-400">{proj.supervisor_name || "Not assigned"}</strong></p>
                    <p>Location: {proj.location || "N/A"}</p>
                    <div className="mt-2 flex items-center justify-between font-bold">
                      <span className="text-slate-400">Progress</span>
                      <span className={isCompleted ? "text-emerald-400" : "text-amber-400"}>
                        {progressPercent}%
                      </span>
                    </div>
                  </div>

                  {proj.rating && (
                    <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                      <div className="flex items-center gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span
                            key={s}
                            className={`text-[13px] ${s <= Number(proj.rating) ? "text-amber-400" : "text-slate-600"}`}
                          >
                            {s <= Number(proj.rating) ? "★" : "☆"}
                          </span>
                        ))}
                        <span className="ml-1 text-xs font-bold text-white">({proj.rating}/5)</span>
                      </div>
                      {proj.client_review && (
                        <p className="mt-1 text-xs text-slate-300 italic">"{proj.client_review}"</p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onInspectProject(proj)}
                  className={`mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    isCompleted
                      ? "bg-emerald-500 text-black hover:bg-emerald-400 shadow-md shadow-emerald-500/20"
                      : "bg-amber-500 text-black hover:bg-amber-400"
                  }`}
                >
                  Inspect A to Z Details
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function DashboardOverview({ stats, isLoading, error }) {
  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm font-semibold text-amber-300">
          {error}
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([title, value, description, Icon, tag, action]) => (
          <button
            key={title}
            type="button"
            onClick={action}
            className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 text-left shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-amber-500/60"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
              <Icon size={23} />
            </div>
            <p className="text-sm font-semibold text-slate-400">{title}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">
              {isLoading ? "..." : value}
            </h2>
            <p className="mt-2 text-xs text-emerald-400">{tag}</p>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </button>
        ))}
      </section>
    </div>
  );
}

function UsersDirectoryPanel({
  users,
  projects = [], // 👈 projects inga edukkurom
  roleFilter,
  setRoleFilter,
  isLoading,
  error,
  onDelete,
  refresh,
}) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            System Users Directory
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Filter, inspect, and manage system accounts and roles.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto bg-[#121B29] p-1.5 rounded-xl border border-slate-800">
          {["construction_company", "supplier", "supervisor", "client"].map(
            (role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                  roleFilter === role
                    ? "bg-amber-500 text-black shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {role.replace("_", " ")}
              </button>
            ),
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-300">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          Loading users directory...
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          No user accounts found matching the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800/60">
            <thead className="bg-[#0B1120]">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  User Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Email Address
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Role Type
                </th>
                {roleFilter === "construction_company" && (
                  <th className="px-6 py-4 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Rating
                  </th>
                )}
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 bg-[#121B29]/30">
              {users.map((user) => {
                // Intha company oda projects-ah match panni ratings calculate panrom 👇
                const companyProjects = (projects || []).filter((p) => {
                  const pCompanyId = String(p.company_id || p.companyId || "");
                  const uId = String(user.id || "");
                  const pCompanyName = String(p.company_name || p.companyName || "").trim().toLowerCase();
                  const uCompanyName = String(user.company_name || user.companyName || user.full_name || "").trim().toLowerCase();
                  const pEmail = String(p.company_email || p.companyEmail || "").trim().toLowerCase();
                  const uEmail = String(user.email || "").trim().toLowerCase();

                  return (
                    (pCompanyId && pCompanyId === uId) ||
                    (pEmail && pEmail === uEmail) ||
                    (pCompanyName && uCompanyName && pCompanyName === uCompanyName)
                  );
                });

                const ratedProjects = companyProjects.filter((p) => Number(p.rating || 0) > 0);
                const avgFromProjects =
                  ratedProjects.length > 0
                    ? ratedProjects.reduce((acc, curr) => acc + Number(curr.rating), 0) / ratedProjects.length
                    : 0;

                const ratingVal = Number(user.avgRating || user.rating || avgFromProjects || 0);
                const reviews = Number(user.reviewCount || ratedProjects.length || 0);

                return (
                  <tr key={user.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-white">
                      {user.full_name || user.fullName || user.company_name || user.companyName || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className="px-3 py-1 text-xs font-black rounded-lg bg-amber-500/10 text-amber-400 uppercase border border-amber-500/20 tracking-wider">
                        {user.role}
                      </span>
                    </td>
                    {roleFilter === "construction_company" && (
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        {ratingVal > 0 ? (
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-black text-amber-300">
                            <span>★</span>
                            <span>{ratingVal.toFixed(1)}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({reviews})</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">No ratings</span>
                        )}
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className="px-3 py-1 inline-flex text-xs font-black rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {user.status || "active"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        type="button"
                        onClick={() => onDelete(user.id)}
                        className="inline-flex items-center gap-1.5 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3.5 py-2 rounded-xl transition border border-red-500/20 font-bold shadow-sm"
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function SupportIssuesPanel({ issues, isLoading, onUpdateIssue, refresh }) {
  const [replyTexts, setReplyTexts] = useState({});

  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            Platform Support Issues & Problem Reports
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Review problems reported by users, update status, and send replies.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"
        >
          <RefreshCcw size={16} /> Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          Loading issues...
        </div>
      ) : issues.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          No problem reports submitted by users yet.
        </div>
      ) : (
        <div className="space-y-4">
          {issues.map((issue) => {
            const currentReply = replyTexts[issue.id] || "";

            return (
              <div
                key={issue.id}
                className="rounded-3xl border border-slate-800 bg-[#0B1120] p-6"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-400 uppercase">
                        {issue.user_role}
                      </span>
                      <span className="text-xs text-slate-400">
                        By {issue.user_name} ({issue.user_email})
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-black text-white">
                      {issue.subject}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {issue.description}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                      issue.status === "Solved"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : issue.status === "Preparing to Solve"
                          ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    }`}
                  >
                    {issue.status}
                  </span>
                </div>

                {issue.admin_reply && (
                  <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-200 space-y-2">
                    <p className="font-extrabold text-amber-400">
                      Conversation / History:
                    </p>
                    <div className="whitespace-pre-wrap leading-6">
                      {issue.admin_reply}
                    </div>
                  </div>
                )}

                <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
                  <textarea
                    value={currentReply}
                    onChange={(e) =>
                      setReplyTexts((prev) => ({
                        ...prev,
                        [issue.id]: e.target.value,
                      }))
                    }
                    placeholder="Type new reply message to user..."
                    rows="2"
                    className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-amber-500"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      Submitted on: {new Date(issue.created_at).toLocaleString()}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const newHistory = issue.admin_reply
                            ? `${issue.admin_reply}\n\nAdmin Reply: ${currentReply}`
                            : `Admin Reply: ${currentReply}`;
                          onUpdateIssue(
                            issue.id,
                            issue.status || "Pending",
                            newHistory,
                          );
                          setReplyTexts((prev) => ({ ...prev, [issue.id]: "" }));
                        }}
                        disabled={!currentReply.trim()}
                        className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-extrabold text-amber-300 transition hover:bg-amber-500 hover:text-black disabled:opacity-40"
                      >
                        <Send size={14} /> Send Reply Message
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateIssue(
                            issue.id,
                            "Preparing to Solve",
                            issue.admin_reply,
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs font-bold text-blue-300 transition hover:bg-blue-500 hover:text-white"
                      >
                        <Clock size={14} /> Preparing to Solve
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateIssue(issue.id, "Solved", issue.admin_reply)
                        }
                        className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-white"
                      >
                        <CheckCircle size={14} /> Solved & Reply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function RevenuePanel({ users, isLoading, refresh }) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">System Revenue</h2>
          <p className="mt-1 text-sm text-slate-400">
            Global revenue metrics and transaction summaries across all sectors.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"
        >
          <RefreshCcw size={16} /> Refresh
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Platform Revenue
          </p>
          <h3 className="mt-3 text-3xl font-extrabold text-emerald-400">
            LKR 2,450,000
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Total aggregated system receipts
          </p>
        </div>
        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Accounts
          </p>
          <h3 className="mt-3 text-3xl font-extrabold text-white">
            {users.length}
          </h3>
          <p className="mt-2 text-sm text-slate-500">Registered users</p>
        </div>
        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            System Status
          </p>
          <h3 className="mt-3 text-3xl font-extrabold text-amber-400">Online</h3>
          <p className="mt-2 text-sm text-slate-500">Database synchronized</p>
        </div>
      </div>
    </section>
  );
}

function TodayBadge() {
  const [today, setToday] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2 text-sm text-slate-300">
      {getTodayLabel(today)}
    </span>
  );
}

function WeatherBadge() {
  const [weather, setWeather] = useState({
    isLoading: true,
    temperature: null,
    label: "Loading weather...",
  });

  useEffect(() => {
    const loadWeather = async (latitude = 6.9271, longitude = 79.8612) => {
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`,
        );
        const data = await response.json();
        const current = data.current_weather;

        if (!current) throw new Error("Weather unavailable");

        setWeather({
          isLoading: false,
          temperature: Math.round(current.temperature),
          label: weatherCodes[current.weathercode] || "Live Weather",
        });
      } catch {
        setWeather({
          isLoading: false,
          temperature: null,
          label: "Weather unavailable",
        });
      }
    };

    loadWeather();
  }, []);

  return (
    <span className="flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-300">
      <CloudSun size={16} />
      {weather.isLoading
        ? "Loading weather..."
        : weather.temperature !== null
          ? `${weather.temperature}°C ${weather.label}`
          : weather.label}
    </span>
  );
}

export default AdminDashboard;