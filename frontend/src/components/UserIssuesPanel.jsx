import React, { useState, useEffect } from "react";
import { AlertCircle, Send } from "lucide-react";

export default function UserIssuesPanel({ roleLabel = "User" }) {
  const [issues, setIssues] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [userReplies, setUserReplies] = useState({});

  const fetchIssues = async () => {
    try {
      setIsLoading(true);
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch("http://localhost:5000/api/admin/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setIssues(data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const handleSubmitIssue = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch("http://localhost:5000/api/admin/issues", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, description }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMsg({
          type: "success",
          text: "Problem reported successfully to Administrator!",
        });
        setSubject("");
        setDescription("");
        fetchIssues();
      } else {
        setStatusMsg({ type: "error", text: data.message });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

  const handleSendUserReply = async (issueId, existingReply) => {
    const userText = String(userReplies[issueId] || "").trim();
    if (!userText) return;

    const combinedReply = existingReply
      ? `${existingReply}\n\n${roleLabel} Reply: ${userText}`
      : `${roleLabel} Reply: ${userText}`;

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch(
        `http://localhost:5000/api/admin/issues/${issueId}/reply`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ admin_reply: combinedReply }),
        },
      );
      const data = await res.json();
      if (data.success) {
        setUserReplies((prev) => ({ ...prev, [issueId]: "" }));
        fetchIssues();
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="text-2xl font-extrabold text-white">Report a Problem</h2>
        <p className="mt-1 text-sm text-slate-400">
          Facing website or system issues? Send a report directly to the Admin.
        </p>

        {statusMsg.text && (
          <div
            className={`mt-4 rounded-xl p-3 text-sm font-bold ${
              statusMsg.type === "success"
                ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                : "bg-red-500/10 text-red-300 border border-red-500/30"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={handleSubmitIssue} className="mt-4 space-y-4">
          <input
            type="text"
            placeholder="Issue Subject (e.g. Stage update error / Payment sync issue)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <textarea
            rows="3"
            placeholder="Describe your problem clearly..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black hover:bg-amber-400 transition"
          >
            Submit Issue to Admin
          </button>
        </form>
      </div>

      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="text-xl font-extrabold text-white">
          Your Reported Issues & Admin Status
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Track resolution progress and check replies from the Admin team.
        </p>

        {isLoading ? (
          <p className="mt-4 text-slate-400">Loading your reports...</p>
        ) : issues.length === 0 ? (
          <p className="mt-4 text-slate-500">
            You haven't reported any problems yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {issues.map((item) => {
              const currentInput = userReplies[item.id] || "";

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-extrabold text-white">
                        {item.subject}
                      </h3>
                      <p className="mt-1 text-sm text-slate-300">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                        item.status === "Solved"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : item.status === "Preparing to Solve"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.admin_reply && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-200 space-y-2">
                      <p className="font-extrabold text-amber-400">
                        Conversation / Admin Reply:
                      </p>
                      <div className="whitespace-pre-wrap leading-6">
                        {item.admin_reply}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800/80 space-y-3">
                    <textarea
                      rows="2"
                      placeholder="Type your reply to admin..."
                      value={currentInput}
                      onChange={(e) =>
                        setUserReplies((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Submitted on: {new Date(item.created_at).toLocaleString()}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleSendUserReply(item.id, item.admin_reply)
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black hover:bg-amber-400 transition"
                      >
                        <Send size={14} /> Send Reply
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}