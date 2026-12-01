import React, { useContext, useEffect, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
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

const Dashboard = () => {
  const { aToken, backendUrl, getDashData, cancelAppointment, dashData } =
    useContext(AdminContext);
  const { slotDateFormat, currency } = useContext(AppContext);

  const [remindersPreview, setRemindersPreview] = useState(null);
  const [sendingReminders, setSendingReminders] = useState(false);

  useEffect(() => {
    if (aToken) {
      getDashData();
    }
  }, [aToken]);

  const handleExportAccounting = async () => {
    try {
      const res = await axios.get(backendUrl + "/api/admin/export-accounting", {
        headers: { aToken },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `PT_Clinic_Accounting_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Accounting CSV exported");
    } catch {
      toast.error("Failed to export accounting CSV");
    }
  };

  const handleBulkReminders = async () => {
    setSendingReminders(true);
    try {
      const { data } = await axios.post(
        backendUrl + "/api/admin/send-reminders",
        {},
        { headers: { aToken } }
      );
      if (data.success) {
        toast.success(data.message);
        setRemindersPreview(data);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingReminders(false);
    }
  };

  if (!dashData) {
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading PT Clinic Operations Dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Operations Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Operations Console
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Admin Overview & Revenue
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleBulkReminders}
            disabled={sendingReminders}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:border-primary hover:text-primary transition"
          >
            <BellIcon className="w-4 h-4 text-primary" />
            {sendingReminders ? "Queueing..." : "Run Tomorrow Reminders"}
          </button>
          <button
            type="button"
            onClick={handleExportAccounting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            <DownloadIcon className="w-4 h-4" />
            Export Accounting CSV
          </button>
        </div>
      </div>

      {/* Top KPI Cards — Featuring Overall Payment Received */}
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
            {(dashData.totalPaymentReceived || 0).toLocaleString()}
          </p>
          <p className="text-xs text-teal-100 mt-1.5">
            {dashData.paidCount || 0} paid visits • Pending: {currency}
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
            {dashData.completedCount || 0} completed • {dashData.videoCount || 0}{" "}
            video consults
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Doctors & Utilisation
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <UsersIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-3">
            {dashData.activeDoctors ?? dashData.doctors} / {dashData.doctors}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Utilisation: {dashData.doctorUtilisation || 0}% • Patients:{" "}
            {dashData.patients}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              No-Show & Cancel Rate
            </span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <VideoIcon className="w-5 h-5" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-3">
            {dashData.noShowRate || 0}%
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {dashData.cancelledCount || 0} cancelled •{" "}
            {dashData.noShowCount || 0} no-shows
          </p>
        </div>
      </div>

      {/* Reminder Batch Output */}
      {remindersPreview && (
        <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 text-xs text-teal-900 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>Bulk Reminder Batch Dispatched:</strong>{" "}
            {remindersPreview.reminders?.length || 0} patient notifications
            queued for upcoming visits (target date:{" "}
            {remindersPreview.tomorrowDate}).
          </div>
          <button
            type="button"
            onClick={() => setRemindersPreview(null)}
            className="font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pipeline Funnel + Department Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            Appointment Pipeline
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            Department Revenue & Volume
          </h2>
          <div className="space-y-2.5 text-xs">
            {(dashData.departmentStats || []).length === 0 ? (
              <p className="text-slate-500">No department bookings yet.</p>
            ) : (
              dashData.departmentStats.map((d) => (
                <div
                  key={d.department}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <p className="font-bold text-slate-800">{d.department}</p>
                    <p className="text-slate-500">{d.visits} visit(s)</p>
                  </div>
                  <span className="font-display font-bold text-sm text-primary">
                    {currency}
                    {d.revenue.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Latest Bookings Table */}
      <section className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="admin-latest-caption" className="font-display text-base font-bold text-slate-900">
            Latest Bookings & Payment Status
          </h2>
          <span className="text-xs text-slate-500">
            Most recent {dashData.lastestAppointments?.length || 0} visits
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="admin-latest-caption"
          className="table-wrapper"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-5">Visit / Doctor</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Slot</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Pipeline</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashData.lastestAppointments || []).map((item) => (
                <tr key={item._id} className="hover:bg-slate-50">
                  <th className="py-3.5 px-5 font-normal">
                    <div className="flex items-center gap-3">
                      <img
                        className="w-9 h-9 rounded-full object-cover bg-slate-100"
                        src={item.docData?.image}
                        alt=""
                      />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.docData?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.visitId || String(item._id).slice(-6)} •{" "}
                          {item.mode || "In-Clinic"}
                        </p>
                      </div>
                    </div>
                  </th>
                  <td className="py-3.5 px-4 text-slate-700">
                    {item.userData?.name}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {slotDateFormat(item.slotDate)} • {item.slotTime}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        item.payment
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {currency}
                      {item.amount} ({item.payment ? "Paid" : "Pending"})
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                    {item.cancelled
                      ? "Cancelled"
                      : item.isCompleted
                      ? "Completed"
                      : item.pipelineStatus || "Requested"}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {item.cancelled ? (
                      <span className="text-xs font-semibold text-rose-600">
                        Cancelled
                      </span>
                    ) : item.isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircleIcon className="w-4 h-4" /> Completed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => cancelAppointment(item._id)}
                        className="text-xs font-semibold px-3 py-1 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
