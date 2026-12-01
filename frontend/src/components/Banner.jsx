import React from "react";
import { useNavigate } from "react-router-dom";
import { assets } from "../assets/assets_frontend/assets";
import { ArrowRightIcon } from "./Icons";

const Banner = () => {
  const navigate = useNavigate();

  return (
    <section className="my-14 rounded-3xl bg-slate-900 text-white px-6 sm:px-12 py-10 flex flex-col md:flex-row items-center justify-between gap-8 overflow-hidden relative">
      <div className="space-y-4 max-w-xl z-10">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-400">
          One-Click Family Care
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
          Manage your visits, family dependents, and signed prescriptions in one calm place.
        </h2>
        <p className="text-sm text-slate-300">
          No subscriptions, no hidden fees. Book your next follow-up in one click and download accounting-ready receipts anytime.
        </p>
        <button
          type="button"
          onClick={() => {
            navigate("/login");
            window.scrollTo(0, 0);
          }}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-6 py-3 rounded-full text-sm font-semibold transition"
        >
          Create Patient Account
          <ArrowRightIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="hidden md:block w-64 lg:w-72 flex-shrink-0">
        <img
          src={assets.appointment_img}
          alt="PT Clinic care team"
          className="w-full h-auto object-contain rounded-2xl"
        />
      </div>
    </section>
  );
};

export default Banner;
