import React, { useContext } from "react";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { NavLink } from "react-router-dom";
import {
  CalendarIcon,
  HomeIcon,
  UserPlusIcon,
  UsersIcon,
} from "./Icons";

const Sidebar = () => {
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  const itemClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 md:px-6 py-3 mx-2 rounded-xl text-sm font-medium transition ${
      isActive
        ? "bg-primary text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <aside className="min-h-[calc(100vh-4rem)] w-16 md:w-64 flex-shrink-0 bg-white border-r border-slate-200 py-5">
      {aToken && (
        <nav aria-label="Admin navigation" className="space-y-1.5">
          <NavLink to="/admin-dashboard" className={itemClass}>
            <HomeIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Operations Dashboard</span>
          </NavLink>
          <NavLink to="/all-appointments" className={itemClass}>
            <CalendarIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Pipeline & Records</span>
          </NavLink>
          <NavLink to="/add-doctor" className={itemClass}>
            <UserPlusIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Add Specialist</span>
          </NavLink>
          <NavLink to="/doctor-list" className={itemClass}>
            <UsersIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Doctors Directory</span>
          </NavLink>
        </nav>
      )}

      {dToken && (
        <nav aria-label="Doctor navigation" className="space-y-1.5">
          <NavLink to="/doctor-dashboard" className={itemClass}>
            <HomeIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Doctor Dashboard</span>
          </NavLink>
          <NavLink to="/doctor-appointments" className={itemClass}>
            <CalendarIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Consults & Records</span>
          </NavLink>
          <NavLink to="/doctor-profile" className={itemClass}>
            <UsersIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Schedule & Profile</span>
          </NavLink>
        </nav>
      )}
    </aside>
  );
};

export default Sidebar;
