import React, { useContext, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import {
  CalendarIcon,
  MenuIcon,
  StethoscopeIcon,
  XIcon,
} from "./Icons";
import { NotificationBell } from "./NotificationCenter";

const Navbar = () => {
  const navigate = useNavigate();
  const { token, setToken, userData } = useContext(AppContext);
  const [showMenu, setShowMenu] = useState(false);

  const logout = () => {
    setToken(false);
    localStorage.removeItem("token");
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-full text-sm font-medium transition ${
      isActive
        ? "bg-primary-light text-primary font-semibold"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#F7F9F8]/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm group-hover:bg-primary-dark transition">
            <StethoscopeIcon className="w-5 h-5" />
          </span>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900 block leading-none">
              PT Clinic
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              Outpatient & Telehealth
            </span>
          </div>
        </button>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            {({ isActive }) => (
              <span aria-current={isActive ? "page" : undefined}>Home</span>
            )}
          </NavLink>
          <NavLink to="/doctors" className={navLinkClass}>
            {({ isActive }) => (
              <span aria-current={isActive ? "page" : undefined}>Departments & Doctors</span>
            )}
          </NavLink>
          {token && (
            <NavLink to="/my-appointments" className={navLinkClass}>
              {({ isActive }) => (
                <span aria-current={isActive ? "page" : undefined}>Patient Dashboard</span>
              )}
            </NavLink>
          )}
          <NavLink to="/about" className={navLinkClass}>
            {({ isActive }) => (
              <span aria-current={isActive ? "page" : undefined}>Care Model</span>
            )}
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            {({ isActive }) => (
              <span aria-current={isActive ? "page" : undefined}>Contact</span>
            )}
          </NavLink>
        </nav>

        <div className="flex items-center gap-2.5">
          <NotificationBell />
          {token && userData ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/my-appointments")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary transition"
              >
                <CalendarIcon className="w-4 h-4" />
                My Visits
              </button>
              <div className="relative group">
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex items-center gap-2 p-1 pr-3 rounded-full bg-white border border-slate-200 hover:border-slate-300 transition"
                >
                  <img
                    className="w-8 h-8 rounded-full object-cover"
                    src={userData.image}
                    alt={userData.name}
                  />
                  <span className="text-xs font-semibold text-slate-800 max-w-[90px] truncate hidden sm:inline">
                    {userData.name}
                  </span>
                </button>
                <div className="absolute right-0 pt-2 hidden group-hover:block z-40">
                  <div className="w-52 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 flex flex-col gap-1 text-sm">
                    <button
                      type="button"
                      onClick={() => navigate("/my-appointments")}
                      className="text-left px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 font-medium"
                    >
                      Patient Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/my-profile")}
                      className="text-left px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 font-medium"
                    >
                      Profile & Family
                    </button>
                    <hr className="my-1 border-slate-100" />
                    <button
                      type="button"
                      onClick={logout}
                      className="text-left px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 font-medium"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="hidden md:inline-flex items-center px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold shadow-sm transition"
            >
              Sign In / Book
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-expanded={showMenu}
            aria-controls="mobile-nav-drawer"
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-700"
          >
            {showMenu ? <XIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {showMenu && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg"
        >
          <NavLink
            onClick={() => setShowMenu(false)}
            to="/"
            className="block px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Home
          </NavLink>
          <NavLink
            onClick={() => setShowMenu(false)}
            to="/doctors"
            className="block px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Departments & Doctors
          </NavLink>
          {token ? (
            <>
              <NavLink
                onClick={() => setShowMenu(false)}
                to="/my-appointments"
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Patient Dashboard
              </NavLink>
              <NavLink
                onClick={() => setShowMenu(false)}
                to="/my-profile"
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Profile & Family
              </NavLink>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  logout();
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowMenu(false);
                navigate("/login");
              }}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
            >
              Sign In / Create Account
            </button>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
