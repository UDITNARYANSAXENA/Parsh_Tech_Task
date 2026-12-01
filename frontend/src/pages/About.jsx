import React from "react";
import { assets } from "../assets/assets_frontend/assets";
import { ShieldCheckIcon, StethoscopeIcon, VideoIcon } from "../components/Icons";

const About = () => {
  return (
    <div className="py-10 space-y-12">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <img
            src={assets.about_image}
            alt="PT Clinic care model"
            className="w-full rounded-2xl object-cover shadow-md"
          />
        </div>
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Our Care Model
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Built for real clinical operations, designed to feel calm.
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            PT Clinic connects six multi-specialty outpatient departments — General Medicine, Dermatology, Dental, Physiotherapy, Paediatrics, and Mental Wellness — into one unified, subscription-free patient experience.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every booking automatically tracks intake forms, report uploads, versioned consult notes, and doctor-signed prescription PDFs so nothing falls through the cracks between clinic visits and telehealth follow-ups.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <StethoscopeIcon className="w-6 h-6 text-primary" />
          <h2 className="font-display font-bold text-lg text-slate-900">
            Transparent Pricing
          </h2>
          <p className="text-sm text-slate-600">
            Live fees based on mode, duration, follow-up window discounts, and 5-session care bundles — never hidden behind quote forms.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <VideoIcon className="w-6 h-6 text-primary" />
          <h2 className="font-display font-bold text-lg text-slate-900">
            In-Browser Telehealth
          </h2>
          <p className="text-sm text-slate-600">
            WebRTC video rooms with a guided waiting room, reconnect handling, and persistent clinical chat right in your browser.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <ShieldCheckIcon className="w-6 h-6 text-primary" />
          <h2 className="font-display font-bold text-lg text-slate-900">
            Audited Records
          </h2>
          <p className="text-sm text-slate-600">
            Versioned consult notes (v1, v2...) with a strict doctor sign-off release gate before prescriptions unlock for download.
          </p>
        </div>
      </div>
    </div>
  );
};

export default About;
