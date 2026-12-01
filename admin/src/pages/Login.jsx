import React, { useContext, useState } from "react";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { toast } from "react-toastify";
import axios from "axios";
import { ShieldCheckIcon, StethoscopeIcon } from "../components/Icons";

const Login = () => {
  const [state, setState] = useState("Admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const { setAToken, backendUrl } = useContext(AdminContext);
  const { setDToken } = useContext(DoctorContext);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (state === "Admin") {
        const { data } = await axios.post(backendUrl + "/api/admin/login", {
          email,
          password,
        });
        if (data.success) {
          localStorage.setItem("aToken", data.token);
          setAToken(data.token);
          toast.success("Admin login successful");
        } else {
          toast.error(data.message);
        }
      } else {
        const { data } = await axios.post(backendUrl + "/api/doctor/login", {
          email,
          password,
        });
        if (data.success) {
          localStorage.setItem("dToken", data.token);
          localStorage.setItem("dId", data.id);
          setDToken(data.token);
          toast.success("Doctor login successful");
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9F8] p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl p-8">
        <div className="flex items-center gap-2.5 mb-4">
          <span className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
            <StethoscopeIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              PT Clinic Console
            </h1>
            <p className="text-xs text-slate-500">
              Operations & Clinician Workspace
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-6 text-xs font-semibold">
          {["Admin", "Doctor"].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setState(role)}
              className={`py-2.5 rounded-lg transition ${
                state === role
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              {role} Login
            </button>
          ))}
        </div>

        <form onSubmit={onSubmitHandler} className="space-y-4">
          <div>
            <label
              htmlFor="staff-email"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              {state} Email
            </label>
            <input
              id="staff-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@ptclinic.health"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="staff-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-sm transition"
          >
            {busy ? "Signing in..." : `Sign In as ${state}`}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheckIcon className="w-4 h-4 text-primary" />
          Role-scoped clinical access
        </p>
      </div>
    </div>
  );
};

export default Login;
