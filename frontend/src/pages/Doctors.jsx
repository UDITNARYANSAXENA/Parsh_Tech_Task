import React, { useContext, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import {
  HeartIcon,
  MapPinIcon,
  SearchIcon,
  VideoIcon,
} from "../components/Icons";

const Doctors = () => {
  const { speciality } = useParams();
  const decodedSpeciality = speciality ? decodeURIComponent(speciality) : "";
  const navigate = useNavigate();

  const {
    doctors,
    departments,
    currencySymbol,
    userData,
    togglePreferredDoctor,
    normalizeDepartment,
  } = useContext(AppContext);

  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState("All");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyPreferred, setOnlyPreferred] = useState(false);

  const preferredSet = new Set(userData?.preferredDoctors || []);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const docDept = doc.department || normalizeDepartment(doc.speciality);
      if (decodedSpeciality) {
        const target = normalizeDepartment(decodedSpeciality);
        if (docDept !== target && doc.speciality !== decodedSpeciality) {
          return false;
        }
      }
      if (onlyAvailable && !doc.available) return false;
      if (onlyPreferred && !preferredSet.has(doc._id)) return false;
      if (modeFilter !== "All") {
        const modes = doc.modes || ["In-Clinic", "Video"];
        if (!modes.includes(modeFilter)) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${doc.name} ${docDept} ${doc.speciality} ${doc.degree}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    doctors,
    decodedSpeciality,
    onlyAvailable,
    onlyPreferred,
    modeFilter,
    search,
    userData,
  ]);

  return (
    <div className="py-8 space-y-6">
      {/* Header & Search */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Doctor Directory
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {decodedSpeciality
                ? `${normalizeDepartment(decodedSpeciality)} Specialists`
                : "All Clinic Departments & Physicians"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Filter by department, consultation mode, availability, or search by doctor name.
            </p>
          </div>

          <search className="w-full lg:w-80">
            <div className="relative">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor, degree, specialty..."
                aria-label="Search doctors"
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-300 text-sm bg-slate-50 focus:bg-white"
              />
            </div>
          </search>
        </div>

        {/* Filters */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/doctors")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                !decodedSpeciality
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              }`}
            >
              All 6 Departments
            </button>
            {departments.map((dept) => {
              const active =
                decodedSpeciality &&
                normalizeDepartment(decodedSpeciality) === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() =>
                    active
                      ? navigate("/doctors")
                      : navigate(`/doctors/${encodeURIComponent(dept.id)}`)
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {dept.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {["All", "In-Clinic", "Video"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-full font-semibold border transition ${
                  modeFilter === m
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {m === "All" ? "Any Mode" : m}
              </button>
            ))}

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-primary"
              />
              <span className="font-medium text-slate-700">Available now</span>
            </label>

            {userData && (
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyPreferred}
                  onChange={(e) => setOnlyPreferred(e.target.checked)}
                  className="accent-rose-500"
                />
                <span className="font-medium text-slate-700">Preferred</span>
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredDoctors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900">
            No matching doctors found
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing one of your department or mode filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setModeFilter("All");
              setOnlyAvailable(false);
              setOnlyPreferred(false);
              navigate("/doctors");
            }}
            className="mt-4 px-5 py-2 rounded-full bg-primary text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredDoctors.map((item) => {
            const deptName =
              item.department || normalizeDepartment(item.speciality);
            const isPreferred = preferredSet.has(item._id);
            return (
              <div
                key={item._id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all flex flex-col"
              >
                <div
                  onClick={() => navigate(`/appointment/${item._id}`)}
                  className="relative aspect-[4/3] bg-slate-100 cursor-pointer overflow-hidden"
                >
                  <img
                    className="w-full h-full object-cover object-top"
                    src={item.image}
                    alt={item.name}
                  />
                  <span
                    className={`absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      item.available
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-800 text-slate-200"
                    }`}
                  >
                    {item.available ? "Available" : "Offline"}
                  </span>
                  <button
                    type="button"
                    aria-label="Toggle preferred doctor"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePreferredDoctor(item._id);
                    }}
                    className={`absolute top-3 right-3 p-2 rounded-full bg-white/90 shadow-sm ${
                      isPreferred ? "text-rose-500" : "text-slate-400"
                    }`}
                  >
                    <HeartIcon className="w-4 h-4" filled={isPreferred} />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        {deptName}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {item.seniority || "Consultant"}
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-base text-slate-900 mt-1">
                      {item.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.degree} • {item.experience}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 text-sm">
                        {currencySymbol}
                        {item.fees}
                        <span className="text-xs font-normal text-slate-500">
                          {" "}
                          base
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100">
                          <MapPinIcon className="w-3 h-3" /> Clinic
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                          <VideoIcon className="w-3 h-3" /> Video
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/appointment/${item._id}`)}
                      className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-semibold transition"
                    >
                      Check Live Slots & Book
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Doctors;
