import React, { useContext, useEffect, useRef, useState } from "react";
import { Slide, ToastContainer, toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import {
  BellIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  XIcon,
} from "./Icons";

const STORAGE_KEY = "pt_clinic_ops_notifications";

const playSoftChime = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const now = ctx.currentTime;
    if (type === "error") {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    } else {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
    }
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore
  }
};

const CustomToastIcon = ({ type }) => {
  const palette =
    type === "success"
      ? "bg-emerald-500/15 text-emerald-600 ring-emerald-500/25"
      : type === "error"
      ? "bg-rose-500/15 text-rose-600 ring-rose-500/25"
      : type === "warning"
      ? "bg-amber-500/15 text-amber-600 ring-amber-500/25"
      : "bg-teal-500/15 text-teal-700 ring-teal-500/25";

  return (
    <span
      className={`w-8 h-8 rounded-xl flex items-center justify-center ring-1 flex-shrink-0 ${palette}`}
    >
      {type === "success" ? (
        <CheckCircleIcon className="w-4 h-4" />
      ) : (
        <ShieldCheckIcon className="w-4 h-4" />
      )}
    </span>
  );
};

const CustomCloseButton = ({ closeToast }) => (
  <button
    type="button"
    onClick={closeToast}
    aria-label="Dismiss notification"
    className="self-center ml-2 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
  >
    <XIcon className="w-3.5 h-3.5" />
  </button>
);

export const InteractiveToastContainer = () => (
  <ToastContainer
    position="top-right"
    autoClose={3800}
    hideProgressBar={false}
    newestOnTop
    closeOnClick
    pauseOnFocusLoss
    draggable
    pauseOnHover
    transition={Slide}
    icon={CustomToastIcon}
    closeButton={CustomCloseButton}
    toastClassName={(ctx) =>
      `pt-toast pt-toast--${ctx?.type || "default"}`
    }
  />
);

export const NotificationBell = () => {
  const navigate = useNavigate();
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  const [open, setOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const panelRef = useRef(null);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const inferOpsRoute = (text = "") => {
    const lower = String(text).toLowerCase();
    if (dToken) {
      if (lower.includes("profile") || lower.includes("schedule")) {
        return { route: "/doctor-profile", actionLabel: "Profile" };
      }
      if (
        lower.includes("payment") ||
        lower.includes("cash") ||
        lower.includes("record") ||
        lower.includes("prescription") ||
        lower.includes("video") ||
        lower.includes("patient") ||
        lower.includes("appointment")
      ) {
        return { route: "/doctor-appointments", actionLabel: "Open Queue" };
      }
      return { route: "/doctor-dashboard", actionLabel: "Dashboard" };
    }
    if (aToken) {
      if (lower.includes("doctor added") || lower.includes("availability")) {
        return { route: "/doctor-list", actionLabel: "Doctors" };
      }
      if (
        lower.includes("appointment") ||
        lower.includes("pipeline") ||
        lower.includes("paid") ||
        lower.includes("cancel")
      ) {
        return { route: "/all-appointments", actionLabel: "Pipeline" };
      }
      return { route: "/admin-dashboard", actionLabel: "Dashboard" };
    }
    return { route: "/", actionLabel: "View" };
  };

  useEffect(() => {
    const unsubscribe = toast.onChange((payload) => {
      if (payload.status !== "added") return;
      const text =
        typeof payload.content === "string"
          ? payload.content
          : "Operations alert";
      const type = payload.type || "info";
      if (soundRef.current) playSoftChime(type);

      const meta = inferOpsRoute(text);
      const entry = {
        id: `${payload.id}-${Date.now()}`,
        text,
        type,
        route: meta.route,
        actionLabel: meta.actionLabel,
        timestamp: Date.now(),
        read: false,
      };
      setItems((prev) => {
        const next = [entry, ...prev].slice(0, 15);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    });
    return () => unsubscribe();
  }, [aToken, dToken]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDocClick);
    return () => document.removeEventListener("pointerdown", onDocClick);
  }, [open]);

  const unreadCount = items.filter((i) => !i.read).length;

  const markAllRead = () => {
    setItems((prev) => {
      const next = prev.map((i) => ({ ...i, read: true }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const clearAll = () => {
    setItems([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleItemClick = (item) => {
    setItems((prev) => {
      const next = prev.map((x) =>
        x.id === item.id ? { ...x, read: true } : x
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    setOpen(false);
    if (item.route) navigate(item.route);
  };

  const formatTimeAgo = (ts) => {
    const mins = Math.floor((Date.now() - ts) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative p-2.5 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:border-primary hover:text-primary transition"
      >
        <BellIcon className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white/95 backdrop-blur-xl border border-slate-200 rounded-3xl shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <p className="font-display text-sm font-bold text-slate-900">
                Console Alerts
              </p>
              <p className="text-[11px] text-slate-500">
                {unreadCount} unread notification(s)
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setSoundOn((s) => !s)}
                className={`px-2 py-1 rounded-full border font-semibold ${
                  soundOn
                    ? "bg-teal-50 text-primary border-teal-200"
                    : "bg-white text-slate-500 border-slate-200"
                }`}
              >
                {soundOn ? "Chime On" : "Muted"}
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="font-semibold text-primary hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No console alerts yet. Patient check-ins, cash payments, and video lobby events appear here.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition ${
                    !item.read ? "bg-teal-50/40" : ""
                  }`}
                >
                  <CustomToastIcon type={item.type} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-800 leading-snug">
                      {item.text}
                    </p>
                    <div className="flex items-center justify-between mt-1 text-[10px]">
                      <span className="text-slate-400">
                        {formatTimeAgo(item.timestamp)}
                      </span>
                      <span className="font-semibold text-primary">
                        {item.actionLabel} →
                      </span>
                    </div>
                  </div>
                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={clearAll}
                className="text-[11px] font-semibold text-slate-500 hover:text-rose-600"
              >
                Clear history
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
