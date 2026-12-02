import React, { useContext, useEffect, useMemo, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import TelehealthRoom from "../../components/TelehealthRoom";
import VisitRecordModal from "../../components/VisitRecordModal";
import {
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  SearchIcon,
  UsersIcon,
  VideoIcon,
} from "../../components/Icons";

const STAGES = [
  "Requested",
  "Confirmed",
  "Checked-in",
  "In consult",
  "Completed",
  "Follow-up",
  "No-show",
  "Cancelled",
];

const DoctorAppointments = () => {
  const {
    dToken,
    backendUrl,
    appointments,
    getAppointments,
    completeAppointment,
    cancelAppointment,
    advancePipeline,
    updatePaymentStatus,
    profileData,
    getProfileData,
  } = useContext(DoctorContext);
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext);

  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState("All");
  const [telehealthAppt, setTelehealthAppt] = useState(null);
  const [recordAppt, setRecordAppt] = useState(null);
  const [recordInitialTab, setRecordInitialTab] = useState("notes");

  useEffect(() => {
    if (dToken) {
      getAppointments();
      getProfileData();
    }
  }, [dToken]);

  const filtered = useMemo(() => {
    return appointments.filter((item) => {
      if (modeFilter !== "All" && (item.mode || "In-Clinic") !== modeFilter)
        return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.visitId || ""} ${item.userData?.name || ""} ${
          item.patientFor?.name || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, modeFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Consultation Queue
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Appointments & Patient Records
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient or Visit ID..."
              className="pl-9 pr-3 py-2 rounded-full border border-slate-300 text-xs bg-white"
            />
          </div>

          {["All", "Video", "In-Clinic"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border ${
                modeFilter === m
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-label="Doctor appointments table"
          className="table-wrapper"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Patient / Visit</th>
                <th className="py-3.5 px-4">Date & Mode</th>
                <th className="py-3.5 px-4">Readiness</th>
                <th className="py-3.5 px-4">Pipeline</th>
                <th className="py-3.5 px-4 text-right">Consult & Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const stage = item.cancelled
                  ? item.pipelineStatus === "No-show"
                    ? "No-show"
                    : "Cancelled"
                  : item.isCompleted
                  ? item.pipelineStatus === "Follow-up"
                    ? "Follow-up"
                    : "Completed"
                  : item.pipelineStatus || "Requested";

                return (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <th className="py-3.5 px-4 font-normal">
                      <div className="flex items-center gap-3">
                        <img
                          className="w-9 h-9 rounded-full object-cover bg-slate-100"
                          src={item.userData?.image}
                          alt=""
                        />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {item.patientFor?.isDependent
                              ? `${item.patientFor.name} (${item.patientFor.relation})`
                              : item.userData?.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.visitId || String(item._id).slice(-6)} • Age{" "}
                            {calculateAge(item.userData?.dob) || "-"}
                          </p>
                        </div>
                      </div>
                    </th>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <p className="font-semibold">
                        {slotDateFormat(item.slotDate)}, {item.slotTime}
                      </p>
                      <p className="text-slate-500">
                        {item.mode || "In-Clinic"} • {item.duration || 30}m
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            item.payment
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.payment
                            ? `Paid (${
                                item.paymentDetails?.method || "Received"
                              }) ${currency}${item.amount}`
                            : `Pending ${currency}${item.amount}`}
                        </span>
                        {!item.cancelled && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePaymentStatus(
                                item._id,
                                !item.payment,
                                !item.payment ? "Cash at Clinic" : ""
                              )
                            }
                            className={`px-2 py-0.5 rounded-full border transition ${
                              item.payment
                                ? "border-slate-300 text-slate-600 hover:bg-slate-100"
                                : "border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {item.payment ? "Set Unpaid" : "Mark Cash Paid"}
                          </button>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            item.intake?.completed
                              ? "bg-teal-100 text-teal-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          Intake {item.intake?.completed ? "✓" : "–"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            item.prescriptionSignedOff
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.prescriptionSignedOff ? "Rx Signed" : "Rx Open"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Pipeline stage for ${item.visitId}`}
                        value={stage}
                        onChange={(e) =>
                          advancePipeline(item._id, e.target.value)
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {!item.cancelled &&
                          !item.isCompleted &&
                          item.mode === "Video" && (
                            <button
                              type="button"
                              onClick={() => setTelehealthAppt(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-white text-[11px] font-semibold"
                            >
                              <VideoIcon className="w-3.5 h-3.5" /> Video Room
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => {
                            setRecordInitialTab("profile");
                            setRecordAppt(item);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-semibold"
                        >
                          <UsersIcon className="w-3.5 h-3.5" /> Patient Profile
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRecordInitialTab("notes");
                            setRecordAppt(item);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold"
                        >
                          <FileTextIcon className="w-3.5 h-3.5" /> Update Record
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRecordInitialTab("pdf");
                            setRecordAppt(item);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-semibold"
                        >
                          <DownloadIcon className="w-3.5 h-3.5" /> PDF / Docs
                        </button>

                        {!item.cancelled && !item.isCompleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => completeAppointment(item._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold"
                            >
                              <CheckCircleIcon className="w-3 h-3" /> Done
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelAppointment(item._id)}
                              className="px-2.5 py-1.5 rounded-full border border-rose-200 text-rose-600 text-[11px] font-semibold"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <TelehealthRoom
        open={Boolean(telehealthAppt)}
        onClose={() => {
          setTelehealthAppt(null);
          getAppointments();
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
          getAppointments();
        }}
      />
    </div>
  );
};

export default DoctorAppointments;
