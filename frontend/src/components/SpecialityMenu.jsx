import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { ArrowRightIcon, ClockIcon, VideoIcon } from "./Icons";

const SpecialityMenu = () => {
  const { departments } = useContext(AppContext);

  return (
    <section id="speciality" className="py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Department Hub
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Six Specialties, One Care Record
          </h2>
        </div>
        <p className="text-sm text-slate-600 max-w-md">
          Parameter-driven consultations with transparent pricing, dynamic
          scheduling, and department-tailored intake.
        </p>
      </div>

      {/* Equal-weight 6 department tiles as required by PDF Section 12 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <Link
            key={dept.id}
            to={`/doctors/${encodeURIComponent(dept.id)}`}
            onClick={() => window.scrollTo(0, 0)}
            className="group bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between hover:border-primary/50 hover:shadow-md transition-all"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${dept.accent}`}
                >
                  {dept.label}
                </span>
                {dept.bundleEligible && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    5-Pack -15%
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {dept.tagline}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5" />
                  {dept.defaultDuration}m
                </span>
                <span className="inline-flex items-center gap-1">
                  <VideoIcon className="w-3.5 h-3.5" />
                  Clinic / Video
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition">
                View <ArrowRightIcon className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default SpecialityMenu;
