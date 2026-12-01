import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { HeartIcon, VideoIcon } from "./Icons";

const TopDoctors = () => {
  const navigate = useNavigate();
  const {
    doctors,
    currencySymbol,
    userData,
    togglePreferredDoctor,
    normalizeDepartment,
  } = useContext(AppContext);

  const preferredSet = new Set(userData?.preferredDoctors || []);

  return (
    <section className="py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Clinical Team
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Featured Physicians
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            navigate("/doctors");
            window.scrollTo(0, 0);
          }}
          className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:border-primary hover:text-primary transition"
        >
          View full directory
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {doctors.slice(0, 8).map((item) => {
          const isPreferred = preferredSet.has(item._id);
          return (
            <div
              key={item._id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
            >
              <div
                onClick={() => {
                  navigate(`/appointment/${item._id}`);
                  window.scrollTo(0, 0);
                }}
                className="relative bg-slate-100 aspect-[4/3] overflow-hidden cursor-pointer"
              >
                <img
                  className="w-full h-full object-cover object-top"
                  src={item.image}
                  alt={item.name}
                />
                <span
                  className={`absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full backdrop-blur ${
                    item.available
                      ? "bg-emerald-500/90 text-white"
                      : "bg-slate-800/80 text-slate-200"
                  }`}
                >
                  {item.available ? "Available" : "Unavailable"}
                </span>
                <button
                  type="button"
                  aria-label="Save preferred doctor"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePreferredDoctor(item._id);
                  }}
                  className={`absolute top-3 right-3 p-2 rounded-full bg-white/90 shadow-sm transition ${
                    isPreferred ? "text-rose-500" : "text-slate-400 hover:text-rose-500"
                  }`}
                >
                  <HeartIcon className="w-4 h-4" filled={isPreferred} />
                </button>
              </div>

              <div
                onClick={() => {
                  navigate(`/appointment/${item._id}`);
                  window.scrollTo(0, 0);
                }}
                className="p-4 flex-1 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-primary">
                    {item.department || normalizeDepartment(item.speciality)}
                  </p>
                  <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.degree} • {item.experience}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    {currencySymbol}
                    {item.fees}
                    <span className="font-normal text-slate-500"> / consult</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-teal-700 font-medium bg-teal-50 px-2 py-0.5 rounded-full">
                    <VideoIcon className="w-3 h-3" /> Video
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default TopDoctors;
