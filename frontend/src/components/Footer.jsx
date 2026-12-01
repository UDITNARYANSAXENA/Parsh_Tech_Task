import React from "react";
import { Link } from "react-router-dom";
import { StethoscopeIcon } from "./Icons";

const Footer = () => {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-sm">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center">
              <StethoscopeIcon className="w-4 h-4" />
            </span>
            <span className="font-display font-bold text-lg text-slate-900">
              PT Clinic
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed max-w-sm">
            Multi-specialty outpatient and telehealth platform covering General Medicine, Dermatology, Dental, Physiotherapy, Paediatrics, and Mental Wellness.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <p className="font-display font-bold text-slate-900 text-xs uppercase tracking-wider">
            Platform
          </p>
          <ul className="space-y-2 text-slate-600">
            <li><Link to="/" className="hover:text-primary">Home</Link></li>
            <li><Link to="/doctors" className="hover:text-primary">Departments & Doctors</Link></li>
            <li><Link to="/my-appointments" className="hover:text-primary">Patient Dashboard</Link></li>
            <li><Link to="/about" className="hover:text-primary">Care Model</Link></li>
            <li><Link to="/contact" className="hover:text-primary">Contact</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          <p className="font-display font-bold text-slate-900 text-xs uppercase tracking-wider">
            Clinic Desk
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>Tel: +91 7505266931</li>
            <li>Support: care@ptclinic.health</li>
            <li>Hours: Mon–Sun, 9:00 AM – 9:00 PM</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PT Clinic. Multi-specialty Outpatient & Telehealth Platform.
      </div>
    </footer>
  );
};

export default Footer;
