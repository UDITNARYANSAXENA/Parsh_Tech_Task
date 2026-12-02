import React from "react";
import { assets } from "../assets/assets_frontend/assets";
import { ClockIcon, MapPinIcon } from "../components/Icons";

const Contact = () => {
  return (
    <div className="py-10">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <img
            src={assets.contact_image}
            alt="PT Clinic Reception"
            className="w-full rounded-2xl object-cover shadow-md"
          />
        </div>
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Contact & Support
            </p>
            <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
              We are here to help with every visit.
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <MapPinIcon className="w-4 h-4 text-primary" /> Clinic Address
              </p>
              <p className="text-slate-600">
                PT Clinic Multi-Specialty Center<br />
                Etah, Uttar Pradesh 207001, India
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <ClockIcon className="w-4 h-4 text-primary" /> Support Hours
              </p>
              <p className="text-slate-600">
                Tel: +91 7505266931<br />
                Email: care@ptclinic.health
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
