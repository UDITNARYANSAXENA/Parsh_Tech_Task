import React, { useContext, useEffect, useState } from "react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { EyeIcon, EyeOffIcon, ShieldCheckIcon } from "../components/Icons";

const Login = () => {
  const { backendUrl, token, setToken } = useContext(AppContext);
  const navigate = useNavigate();

  const [authMode, setAuthMode] = useState("Login"); // 'Login' | 'Sign Up'
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (authMode === "Sign Up") {
        const { data } = await axios.post(backendUrl + "/api/user/register", {
          name,
          password,
          email,
        });
        if (data.success) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          toast.success("Welcome to PT Clinic!");
        } else {
          toast.error(data.message);
        }
      } else {
        const { data } = await axios.post(backendUrl + "/api/user/login", {
          email,
          password,
        });
        if (data.success) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          toast.success("Signed in successfully");
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (token) {
      navigate("/my-appointments");
    }
  }, [token]);

  return (
    <div className="min-h-[78vh] flex items-center justify-center py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl p-7 sm:p-9">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-2">
          <ShieldCheckIcon className="w-4 h-4" />
          Patient Portal Access
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {authMode === "Sign Up" ? "Create your patient account" : "Welcome back"}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Book clinic or video consults, manage family profiles, and access signed prescriptions.
        </p>

        {/* Auth Mode Switcher: Only Login & Sign Up */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mt-6 text-xs font-semibold">
          {["Login", "Sign Up"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAuthMode(tab)}
              className={`py-2 rounded-lg transition ${
                authMode === tab
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmitHandler} className="mt-6 space-y-4">
          {authMode === "Sign Up" && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Aarav Sharma"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Email Address <span aria-hidden="true">*</span>
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck="false"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Password <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  authMode === "Sign Up" ? "new-password" : "current-password"
                }
                minLength={authMode === "Sign Up" ? 8 : undefined}
                aria-describedby="password-help"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOffIcon className="w-4 h-4" />
                ) : (
                  <EyeIcon className="w-4 h-4" />
                )}
              </button>
            </div>
            {authMode === "Sign Up" && (
              <p id="password-help" className="text-[11px] text-slate-500 mt-1">
                Minimum 8 characters.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-sm transition disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : authMode === "Sign Up"
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
