import React from "react";
import { useNavigate } from "react-router-dom";
import { assets } from "../assets/assets_frontend/assets";
import {
  ArrowRightIcon,
  CalendarIcon,
  ShieldCheckIcon,
  VideoIcon,
} from "./Icons";

const Header = () => {
  const navigate = useNavigate();

  return (
    <section className="mt-6 rounded-3xl bg-gradient-to-br from-[#0F766E] via-[#115E59] to-[#0F172A] text-white overflow-hidden shadow-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-14 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-teal-100">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            6 Specialties • Zero Subscription • Instant Slot Hold
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.12] tracking-tight">
            Calm, connected care — in clinic or by video.
          </h1>

          <p className="text-slate-200 text-sm sm:text-base max-w-xl leading-relaxed">
            Discover trusted specialists across six departments, see transparent
            live pricing with follow-up & bundle savings, upload reports upfront,
            and consult seamlessly in our encrypted video room.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate("/doctors")}
              className="inline-flex items-center gap-2 bg-white text-slate-900 px-6 py-3.5 rounded-full text-sm font-semibold hover:bg-teal-50 transition shadow-sm"
            >
              Browse Doctors
              <ArrowRightIcon className="w-4 h-4" />
            </button>
            <a
              href="#speciality"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold border border-white/30 text-white hover:bg-white/10 transition"
            >
              Explore 6 Departments
            </a>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15 max-w-lg text-xs">
            <div className="flex items-center gap-2 text-teal-100">
              <CalendarIcon className="w-4 h-4 flex-shrink-0" />
              <span>Real-time slots</span>
            </div>
            <div className="flex items-center gap-2 text-teal-100">
              <VideoIcon className="w-4 h-4 flex-shrink-0" />
              <span>In-browser video</span>
            </div>
            <div className="flex items-center gap-2 text-teal-100">
              <ShieldCheckIcon className="w-4 h-4 flex-shrink-0" />
              <span>Signed Rx PDFs</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative flex items-end justify-center px-6 pt-4 lg:pt-10">
          <img
            src={assets.header_img}
            alt="PT Clinic physicians"
            className="w-full max-w-md object-contain drop-shadow-2xl"
          />
        </div>
      </div>
    </section>
  );
};

export default Header;
