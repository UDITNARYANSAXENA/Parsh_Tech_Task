import React, { useContext, useEffect, useMemo, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import VisitRecordModal from "../../components/VisitRecordModal";
import {
  CheckCircleIcon,
  FileTextIcon,
  SearchIcon,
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

const AllAppointments = () => {
  const {
    aToken,
    backendUrl,
    appointments,
    getAllAppointments,
    cancelAppointment,
    advancePipelineAdmin,
    doctors,
    getAllDoctors,
  } = useContext(AdminContext);
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [doctorFilter, setDoctorFilter] = useState("All");
  const [viewMode, setViewMode] = useState("active"); // 'active' | 'archive' | 'all'
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    if (aToken) {
      getAllAppointments();
      getAllDoctors();
    }
  }, [aToken]);

  const openAuditRecord = async (item) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/admin/visit-record",
        { appointmentId: item._id },
        { headers: { aToken } }
      );
      if (data.success) {
        setSelectedRecord(data.appointment);
      } else {
        setSelectedRecord(item);
      }
    } catch {
      setSelectedRecord(item);
    }
  };

  const filtered = useMemo(() => {
    return appointments
      .slice()
      .reverse()
      .filter((item) => {
        if (viewMode === "active" && (item.isCompleted || item.cancelled))
          return false;
        if (viewMode === "archive" && !item.isCompleted && !item.cancelled)
          return false;

        const stage = item.cancelled
          ? item.pipelineStatus === "No-show"
            ? "No-show"
            : "Cancelled"
          : item.isCompleted
          ? item.pipelineStatus === "Follow-up"
            ? "Follow-up"
            : "Completed"
          : item.pipelineStatus || "Requested";

        if (statusFilter !== "All" && stage !== statusFilter) return false;
        if (doctorFilter !== "All" && item.docId !== doctorFilter) return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          const hay = `${item.visitId || ""} ${item.userData?.name || ""} ${
            item.docData?.name || ""
          } ${item.department || item.docData?.speciality || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [appointments, viewMode, statusFilter, doctorFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Searchable Appointment Database
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Clinical Pipeline & Visit Archive
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 text-xs font-semibold">
          {[
            { id: "active", label: "Active Pipeline" },
            { id: "archive", label: "Completed Archive" },
            { id: "all", label: "All Visits" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3.5 py-1.5 rounded-xl transition ${
                viewMode === m.id ? "bg-primary text-white" : "text-slate-600"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Visit ID, patient, doctor, department..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>

        <select
          aria-label="Filter by pipeline status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          <option value="All">All Pipeline Stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by doctor"
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          <option value="All">All Doctors</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-label="Appointments pipeline table"
          className="table-wrapper"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Visit / Patient</th>
                <th className="py-3.5 px-4">Doctor & Dept</th>
                <th className="py-3.5 px-4">Slot & Mode</th>
                <th className="py-3.5 px-4">Readiness</th>
                <th className="py-3.5 px-4">Pipeline Stage</th>
                <th className="py-3.5 px-4 text-right">Records / Actions</th>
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
                      <div className="flex items-center gap-2.5">
                        <img
                          className="w-8 h-8 rounded-full object-cover bg-slate-100"
                          src={item.userData?.image}
                          alt=""
                        />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {item.userData?.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.visitId || String(item._id).slice(-6)} • Age{" "}
                            {calculateAge(item.userData?.dob) || "-"}
                          </p>
                        </div>
                      </div>
                    </th>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        {item.docData?.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.department || item.docData?.speciality}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <p>{slotDateFormat(item.slotDate)}</p>
                      <p>
                        {item.slotTime} • {item.mode || "In-Clinic"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 text-[10px] font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            item.payment
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.payment
                            ? `Paid ${currency}${item.amount}`
                            : `Unpaid ${currency}${item.amount}`}
                        </span>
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
                            (item.uploadedReports?.length || 0) > 0
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          Docs ({item.uploadedReports?.length || 0})
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Pipeline stage for ${item.visitId}`}
                        value={stage}
                        onChange={(e) =>
                          advancePipelineAdmin(item._id, e.target.value, false)
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white font-medium"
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
                        {!item.payment && !item.cancelled && (
                          <button
                            type="button"
                            onClick={() =>
                              advancePipelineAdmin(item._id, null, true)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold"
                          >
                            <CheckCircleIcon className="w-3 h-3" /> Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openAuditRecord(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold"
                        >
                          <FileTextIcon className="w-3 h-3" /> Record
                        </button>
                        {!item.cancelled && !item.isCompleted && (
                          <button
                            type="button"
                            onClick={() => cancelAppointment(item._id)}
                            className="px-2.5 py-1 rounded-full border border-rose-200 text-rose-600 text-[11px] font-semibold"
                          >
                            Cancel
                          </button>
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

      <VisitRecordModal
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        appointment={selectedRecord}
        backendUrl={backendUrl}
        role="admin"
        token={aToken}
      />
    </div>
  );
};

export default AllAppointments;
