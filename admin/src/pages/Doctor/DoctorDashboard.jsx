import React, { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import TelehealthRoom from "../../components/TelehealthRoom";
import VisitRecordModal from "../../components/VisitRecordModal";
import {
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  UsersIcon,
  VideoIcon,
  WalletIcon,
} from "../../components/Icons";

const PIPELINE_STAGES = [
  "Requested",
  "Confirmed",
  "Checked-in",
  "In consult",
  "Completed",
  "Follow-up",
];

const DoctorDashboard = () => {
  const {
    dToken,
    backendUrl,
    dashData,
    getDashData,
    completeAppointment,
    cancelAppointment,
    updatePaymentStatus,
    profileData,
    getProfileData,
  } = useContext(DoctorContext);
  const { currency, slotDateFormat } = useContext(AppContext);

  const [telehealthAppt, setTelehealthAppt] = useState(null);
  const [recordAppt, setRecordAppt] = useState(null);
  const [recordInitialTab, setRecordInitialTab] = useState("notes");

  useEffect(() => {
    if (dToken) {
      getDashData();
      getProfileData();
    }
  }, [dToken]);

  if (!dashData) {
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading Doctor Dashboard...
      </div>
    );
  }

  const latestList =
    dashData.latestAppointment || dashData.lastestAppointments || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Clinician Workspace
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {profileData?.name
            ? `Welcome, ${profileData.name}`
            : "Doctor Dashboard & Collections"}
        </h1>
      </div>

      {/* KPI Cards — Featuring Overall Payment Received */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#0F766E] to-[#115E59] text-white p-6 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-100">
              Payment Received Overall
            </span>
            <span className="p-2 rounded-xl bg-white/15">
              <WalletIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold mt-3">
            {currency}
            {(dashData.totalPaymentReceived ?? dashData.earnings ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-teal-100 mt-1.5">
            {dashData.paidAppointmentsCount || 0} paid • Pending: {currency}
            {(dashData.pendingPayments || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Appointments
            </span>
            <span className="p-2 rounded-xl bg-teal-50 text-primary">
              <CalendarIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-3">
            {dashData.appointments}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {dashData.completedCount || 0} completed •{" "}
            {dashData.upcomingCount || 0} upcoming
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Unique Patients
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <UsersIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-3">
            {dashData.patients}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Gross Billable: {currency}
            {(dashData.earnings || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Video vs In-Clinic
            </span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <VideoIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-3">
            {dashData.videoCount || 0} / {dashData.inClinicCount || 0}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Telehealth video vs outpatient visits
          </p>
        </div>
      </div>

      {/* Pipeline Summary */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <h2 className="font-display text-base font-bold text-slate-900 mb-4">
          My Clinical Pipeline
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {PIPELINE_STAGES.map((stage) => (
            <div
              key={stage}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200"
            >
              <p className="text-xs font-medium text-slate-500">{stage}</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1">
                {dashData.pipelineCounts?.[stage] || 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest Bookings & Quick Actions */}
      <section className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            Recent & Upcoming Consultations
          </h2>
          <span className="text-xs text-slate-500">
            Click Record to write notes & sign Rx
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {latestList.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No appointments assigned yet.
            </p>
          ) : (
            latestList.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    className="w-11 h-11 rounded-full object-cover bg-slate-100"
                    src={item.userData?.image}
                    alt=""
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        {item.patientFor?.isDependent
                          ? `${item.patientFor.name} (${item.patientFor.relation})`
                          : item.userData?.name}
                      </p>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {item.visitId || String(item._id).slice(-6)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {slotDateFormat(item.slotDate)} • {item.slotTime} •{" "}
                      {item.mode || "In-Clinic"} •{" "}
                      <span
                        className={
                          item.payment
                            ? "text-emerald-700 font-semibold"
                            : "text-amber-700 font-semibold"
                        }
                      >
                        {currency}
                        {item.amount} ({item.payment ? "Paid" : "Pending"})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!item.cancelled && !item.payment && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePaymentStatus(item._id, true, "Cash at Clinic")
                      }
                      className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Mark Cash Paid
                    </button>
                  )}

                  {!item.cancelled && !item.isCompleted && item.mode === "Video" && (
                    <button
                      type="button"
                      onClick={() => setTelehealthAppt(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold"
                    >
                      <VideoIcon className="w-3.5 h-3.5" /> Start Video
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setRecordInitialTab("profile");
                      setRecordAppt(item);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold"
                  >
                    <UsersIcon className="w-3.5 h-3.5" /> Patient Profile
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRecordInitialTab("notes");
                      setRecordAppt(item);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                  >
                    <FileTextIcon className="w-3.5 h-3.5" /> Patient Record
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRecordInitialTab("pdf");
                      setRecordAppt(item);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold"
                  >
                    <DownloadIcon className="w-3.5 h-3.5" /> PDF / Docs
                  </button>

                  {item.cancelled ? (
                    <span className="text-xs font-semibold text-rose-600 px-2">
                      Cancelled
                    </span>
                  ) : item.isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 px-2">
                      <CheckCircleIcon className="w-4 h-4" /> Completed
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => completeAppointment(item._id)}
                        className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100"
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelAppointment(item._id)}
                        className="px-3 py-1.5 rounded-full border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <TelehealthRoom
        open={Boolean(telehealthAppt)}
        onClose={() => {
          setTelehealthAppt(null);
          getDashData();
        }}
        appointment={telehealthAppt}
        backendUrl={backendUrl}
        doctorName={profileData?.name || "Doctor"}
      />

      <VisitRecordModal
        open={Boolean(recordAppt)}
        onClose={() => setRecordAppt(null)}
        appointment={recordAppt}
        backendUrl={backendUrl}
        role="doctor"
        token={dToken}
        initialTab={recordInitialTab}
        onUpdated={(updated) => {
          setRecordAppt(updated);
          getDashData();
        }}
      />
    </div>
  );
};

export default DoctorDashboard;
