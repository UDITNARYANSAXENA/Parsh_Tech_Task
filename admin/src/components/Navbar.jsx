import React, { useContext } from "react";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { useNavigate } from "react-router-dom";
import { StethoscopeIcon } from "./Icons";
import { NotificationBell } from "./NotificationCenter";

const Navbar = () => {
  const { aToken, setAToken } = useContext(AdminContext);
  const { dToken, setDToken } = useContext(DoctorContext);
  const navigate = useNavigate();

  const logout = () => {
    navigate("/");
    if (aToken) {
      setAToken("");
      localStorage.removeItem("aToken");
    }
    if (dToken) {
      setDToken("");
      localStorage.removeItem("dToken");
      localStorage.removeItem("dId");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex justify-between items-center px-4 sm:px-8 h-16 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
          <StethoscopeIcon className="w-5 h-5" />
        </span>
        <div>
          <span className="font-display font-bold text-base text-slate-900 block leading-none">
            PT Clinic Console
          </span>
          <span className="text-[11px] text-slate-500">
            Clinical Operations & Telehealth
          </span>
        </div>
        <span className="ml-2 px-3 py-0.5 rounded-full bg-primary-light text-primary text-xs font-bold">
          {aToken ? "Administrator" : "Doctor Portal"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        <button
          type="button"
          onClick={logout}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
};

export default Navbar;
