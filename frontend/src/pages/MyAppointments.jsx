import React, { useContext, useEffect, useRef, useState } from "react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ENV } from "../config/env";
import TelehealthRoom from "../components/TelehealthRoom";
import {
  CalendarIcon,
  CheckCircleIcon,
  CreditCardIcon,
  DownloadIcon,
  FileTextIcon,
  RefreshIcon,
  ShieldCheckIcon,
  UploadIcon,
  VideoIcon,
  XIcon,
} from "../components/Icons";

const PIPELINE_STEPS = [
  "Requested",
  "Confirmed",
  "Checked-in",
  "In consult",
  "Completed",
];

const MyAppointments = () => {
  const { backendUrl, token, getDoctorsData, userData, currencySymbol } =
    useContext(AppContext);
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [tab, setTab] = useState("upcoming"); // 'upcoming' | 'history'
  const [activeTelehealthAppt, setActiveTelehealthAppt] = useState(null);
  const [recordModalAppt, setRecordModalAppt] = useState(null);
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [cancelAppt, setCancelAppt] = useState(null);

  const [newSlotDate, setNewSlotDate] = useState("");
  const [newSlotTime, setNewSlotTime] = useState("10:30 AM");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");

  const recordDialogRef = useRef(null);
  const rescheduleDialogRef = useRef(null);
  const cancelDialogRef = useRef(null);

  const months = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const slotDateFormat = (slotDate = "") => {
    if (!slotDate.includes("_")) return slotDate;
    const [d, m, y] = slotDate.split("_");
    return `${d} ${months[Number(m)] || m} ${y}`;
  };

  const getUserAppointments = async () => {
    try {
      const { data } = await axios.get(
        backendUrl + "/api/user/my-appointments",
        { headers: { token } }
      );
      if (data.success) {
        setAppointments(data.appointments.slice().reverse());
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (token) {
      getUserAppointments();
    } else {
      navigate("/login");
    }
  }, [token]);

  useEffect(() => {
    const dlg = recordDialogRef.current;
    if (!dlg) return;
    if (recordModalAppt && !dlg.open) dlg.showModal();
    else if (!recordModalAppt && dlg.open) dlg.close();
  }, [recordModalAppt]);

  useEffect(() => {
    const dlg = rescheduleDialogRef.current;
    if (!dlg) return;
    if (rescheduleAppt && !dlg.open) dlg.showModal();
    else if (!rescheduleAppt && dlg.open) dlg.close();
  }, [rescheduleAppt]);

  useEffect(() => {
    const dlg = cancelDialogRef.current;
    if (!dlg) return;
    if (cancelAppt && !dlg.open) dlg.showModal();
    else if (!cancelAppt && dlg.open) dlg.close();
  }, [cancelAppt]);

  const payWithRazorpay = async (appointmentId) => {
    try {
      if (!window.Razorpay) {
        await new Promise((resolve) => {
          const script = document.createElement("script");
          script.src = ENV.RAZORPAY_SCRIPT_URL;
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });
      }
      const { data } = await axios.post(
        backendUrl + "/api/user/payment-razorpay",
        { appointmentId },
        { headers: { token } }
      );
      if (!data.success) {
        return toast.error(data.message || "Could not initiate Razorpay order");
      }
      if (!window.Razorpay) {
        return toast.error("Razorpay checkout script failed to load");
      }

      const options = {
        key: data.key || ENV.RAZORPAY_KEY_ID,
        amount: data.order.amount,
        currency: data.order.currency,
        name: ENV.CLINIC_NAME,
        description: "Consultation Fee Payment",
        order_id: data.order.id,
        receipt: data.order.receipt,
        handler: async (response) => {
          try {
            const verifyRes = await axios.post(
              backendUrl + "/api/user/verifyRazorpay",
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                appointmentId,
              },
              { headers: { token } }
            );
            if (verifyRes.data.success) {
              toast.success("Payment received! Appointment confirmed.");
              getUserAppointments();
            } else {
              toast.error(verifyRes.data.message);
            }
          } catch (err) {
            toast.error(err.message);
          }
        },
        prefill: {
          name: userData?.name || "",
          email: userData?.email || "",
        },
        theme: { color: "#0F766E" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelAppt) return;
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/cancel-appointment",
        { appointmentId: cancelAppt._id, reason: cancelReason },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        setCancelAppt(null);
        setCancelReason("");
        getUserAppointments();
        getDoctorsData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleAppt || !newSlotDate) return;
    // Convert YYYY-MM-DD from date input into D_M_YYYY
    const [y, m, d] = newSlotDate.split("-").map(Number);
    const formattedDate = `${d}_${m}_${y}`;
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/reschedule-appointment",
        {
          appointmentId: rescheduleAppt._id,
          newSlotDate: formattedDate,
          newSlotTime,
          reason: rescheduleReason,
        },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        setRescheduleAppt(null);
        setRescheduleReason("");
        getUserAppointments();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const downloadPdf = async (endpoint, fallbackName) => {
    try {
      const res = await axios.get(backendUrl + endpoint, {
        headers: { token },
        responseType: "blob",
      });
      const disposition = res.headers["content-disposition"] || "";
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : fallbackName;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(
        err.response?.status === 403
          ? "Prescription unlocks after the doctor signs off."
          : "Could not download PDF"
      );
    }
  };

  const handleUploadExtraReport = async (appointmentId, file) => {
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("report", file);
      formData.append("appointmentId", appointmentId);
      const { data } = await axios.post(
        backendUrl + "/api/user/upload-report",
        formData,
        { headers: { token } }
      );
      if (data.success) {
        toast.success("Report attached to visit record");
        getUserAppointments();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const upcomingList = appointments.filter(
    (a) => !a.cancelled && !a.isCompleted
  );
  const historyList = appointments.filter((a) => a.cancelled || a.isCompleted);
  const visibleList = tab === "upcoming" ? upcomingList : historyList;

  const totalSpent = appointments
    .filter((a) => a.payment)
    .reduce((sum, a) => sum + Number(a.amount || 0), 0);

  return (
    <div className="py-8 space-y-6">
      {/* Patient Dashboard Top Summary */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={userData?.image}
            alt={userData?.name}
            className="w-16 h-16 rounded-2xl object-cover bg-slate-100 border border-slate-200"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Patient Care Dashboard
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {userData?.name || "My Care Hub"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {userData?.email} • {(userData?.familyMembers || []).length} saved
              family profile(s)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="font-display text-xl font-bold text-slate-900">
              {upcomingList.length}
            </p>
            <p className="text-[11px] text-slate-500">Upcoming</p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="font-display text-xl font-bold text-slate-900">
              {appointments.filter((a) => a.isCompleted).length}
            </p>
            <p className="text-[11px] text-slate-500">Completed</p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-teal-50 border border-teal-200">
            <p className="font-display text-xl font-bold text-primary">
              {currencySymbol}
              {totalSpent}
            </p>
            <p className="text-[11px] text-teal-800">Paid Total</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className={`px-4 py-2 rounded-xl transition ${
              tab === "upcoming"
                ? "bg-primary text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Upcoming Visits ({upcomingList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`px-4 py-2 rounded-xl transition ${
              tab === "history"
                ? "bg-primary text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Visit History & Records ({historyList.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate("/doctors")}
          className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
        >
          + Book New Consultation
        </button>
      </div>

      {/* Appointments List */}
      {visibleList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900">
            {tab === "upcoming"
              ? "No upcoming consultations"
              : "No past visits recorded yet"}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Browse our six departments to book an in-clinic or video visit.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleList.map((item) => {
            const stage = item.cancelled
              ? "Cancelled"
              : item.isCompleted
              ? item.pipelineStatus === "Follow-up"
                ? "Follow-up"
                : "Completed"
              : item.pipelineStatus || "Requested";

            return (
              <article
                key={item._id}
                className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={item.docData?.image}
                      alt={item.docData?.name}
                      className="w-20 h-20 rounded-2xl object-cover object-top bg-slate-100 flex-shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {item.visitId || String(item._id).slice(-6).toUpperCase()}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            item.mode === "Video"
                              ? "bg-teal-50 text-teal-700 border border-teal-200"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.mode || "In-Clinic"} • {item.duration || 30}m
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            item.cancelled
                              ? "bg-rose-50 text-rose-700"
                              : item.isCompleted
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {stage}
                        </span>
                      </div>

                      <h2 className="font-display font-bold text-lg text-slate-900">
                        {item.docData?.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {item.department || item.docData?.speciality}
                        {item.patientFor?.isDependent
                          ? ` • Patient: ${item.patientFor.name} (${item.patientFor.relation})`
                          : ""}
                      </p>
                      <p className="text-xs font-medium text-slate-700 flex items-center gap-1.5 pt-0.5">
                        <CalendarIcon className="w-3.5 h-3.5 text-primary" />
                        {slotDateFormat(item.slotDate)} at {item.slotTime}
                        <span className="mx-1">•</span>
                        <span className="font-bold text-slate-900">
                          {currencySymbol}
                          {item.amount}
                        </span>
                        <span
                          className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            item.payment
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.payment ? "Paid" : "Payment Pending"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {!item.cancelled && !item.isCompleted && item.mode === "Video" && (
                      <button
                        type="button"
                        onClick={() => setActiveTelehealthAppt(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold shadow-sm transition"
                      >
                        <VideoIcon className="w-4 h-4" />
                        Join Video Room
                      </button>
                    )}

                    {!item.cancelled && !item.payment && !item.isCompleted && (
                      <button
                        type="button"
                        onClick={() => payWithRazorpay(item._id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                      >
                        <CreditCardIcon className="w-4 h-4" />
                        Pay Online (Razorpay {currencySymbol}
                        {item.amount})
                      </button>
                    )}

                    {!item.cancelled && !item.isCompleted && (
                      <>
                        <button
                          type="button"
                          onClick={() => setRescheduleAppt(item)}
                          className="px-3.5 py-2 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelAppt(item)}
                          className="px-3.5 py-2 rounded-full border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {(item.isCompleted || item.cancelled) && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/appointment/${item.docId}?mode=${encodeURIComponent(
                              item.mode || "In-Clinic"
                            )}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold transition"
                      >
                        <RefreshIcon className="w-3.5 h-3.5" />
                        One-Click Rebook
                      </button>
                    )}
                  </div>
                </div>

                {/* Pipeline Stepper */}
                {!item.cancelled && (
                  <div className="grid grid-cols-5 gap-1.5 pt-2">
                    {PIPELINE_STEPS.map((stepName, idx) => {
                      const activeIdx = Math.max(
                        0,
                        PIPELINE_STEPS.indexOf(
                          stage === "Follow-up" ? "Completed" : stage
                        )
                      );
                      const done = idx <= activeIdx;
                      return (
                        <div key={stepName} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? "bg-primary" : "bg-slate-200"
                            }`}
                          />
                          <p
                            className={`text-[10px] font-medium truncate ${
                              done ? "text-primary font-semibold" : "text-slate-400"
                            }`}
                          >
                            {stepName}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Records, Reports, Prescription & Invoice Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRecordModalAppt(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition"
                    >
                      <FileTextIcon className="w-3.5 h-3.5" />
                      Visit Record
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadPdf(
                          `/api/user/prescription-pdf/${item._id}`,
                          `Prescription_${item.visitId || item._id}.pdf`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition ${
                        item.prescriptionSignedOff
                          ? "bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100"
                          : "bg-slate-50 text-slate-400 border border-slate-200 cursor-not-allowed"
                      }`}
                    >
                      <DownloadIcon className="w-3.5 h-3.5" />
                      {item.prescriptionSignedOff
                        ? "Prescription PDF"
                        : "Rx Locked (Awaiting Sign-Off)"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadPdf(
                          `/api/user/invoice-pdf/${item._id}`,
                          `Invoice_${item.visitId || item._id}.pdf`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition"
                    >
                      <DownloadIcon className="w-3.5 h-3.5" />
                      Invoice PDF
                    </button>
                  </div>

                  {!item.cancelled && (
                    <label className="inline-flex items-center gap-1.5 text-primary font-semibold cursor-pointer hover:underline">
                      <UploadIcon className="w-3.5 h-3.5" />
                      Attach Report ({item.uploadedReports?.length || 0})
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/jpg"
                        onChange={(e) =>
                          handleUploadExtraReport(item._id, e.target.files?.[0])
                        }
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Telehealth Video Room */}
      <TelehealthRoom
        open={Boolean(activeTelehealthAppt)}
        onClose={() => {
          setActiveTelehealthAppt(null);
          getUserAppointments();
        }}
        appointment={activeTelehealthAppt}
        backendUrl={backendUrl}
        role="patient"
        participantName={userData?.name || "Patient"}
      />

      {/* Visit Record Viewer <dialog> */}
      <dialog
        ref={recordDialogRef}
        aria-labelledby="visit-record-title"
        onClose={() => setRecordModalAppt(null)}
      >
        {recordModalAppt && (
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h1 id="visit-record-title" className="font-display font-bold text-lg">
                  Visit Record • {recordModalAppt.visitId}
                </h1>
                <p className="text-xs text-slate-300">
                  {recordModalAppt.docData?.name} •{" "}
                  {slotDateFormat(recordModalAppt.slotDate)}
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setRecordModalAppt(null)}
                aria-label="Close visit record"
                className="p-2 rounded-xl hover:bg-slate-800"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <ShieldCheckIcon className="w-4 h-4 text-primary" />
                  {recordModalAppt.prescriptionSignedOff
                    ? `Signed off by ${recordModalAppt.signedOffBy}`
                    : "Pending doctor sign-off (Release Gate active)"}
                </span>
                <span className="text-slate-500">
                  Note versions: v{recordModalAppt.noteVersions?.length || 0}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {Object.entries(recordModalAppt.visitRecord?.vitals || {}).map(
                  ([k, v]) => (
                    <div
                      key={k}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <p className="uppercase text-[10px] text-slate-400 font-bold">
                        {k}
                      </p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {v || "-"}
                      </p>
                    </div>
                  )
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Chief Complaint
                  </p>
                  <p className="text-slate-800 mt-0.5">
                    {recordModalAppt.visitRecord?.chiefComplaint ||
                      recordModalAppt.intake?.symptoms ||
                      "Not recorded yet"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Findings & Diagnosis
                  </p>
                  <p className="text-slate-800 mt-0.5">
                    {recordModalAppt.visitRecord?.findings || "—"}{" "}
                    {recordModalAppt.visitRecord?.diagnosis
                      ? `(${recordModalAppt.visitRecord.diagnosis})`
                      : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Care Plan
                  </p>
                  <p className="text-slate-800 mt-0.5">
                    {recordModalAppt.visitRecord?.plan || "—"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Prescriptions
                </p>
                {!recordModalAppt.prescriptionSignedOff ? (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-xl">
                    Prescriptions become visible and downloadable once the doctor completes sign-off.
                  </p>
                ) : (recordModalAppt.visitRecord?.prescriptions || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No medications listed.</p>
                ) : (
                  <div className="space-y-2">
                    {recordModalAppt.visitRecord.prescriptions.map((med, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex justify-between gap-4"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{med.medicine}</p>
                          <p className="text-slate-600">
                            {med.dosage} • {med.frequency} • {med.duration}
                          </p>
                          {med.instructions && (
                            <p className="text-slate-500 mt-0.5">{med.instructions}</p>
                          )}
                        </div>
                        <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>

      {/* Reschedule <dialog> */}
      <dialog
        ref={rescheduleDialogRef}
        aria-labelledby="reschedule-title"
        onClose={() => setRescheduleAppt(null)}
      >
        {rescheduleAppt && (
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-white rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <h1 id="reschedule-title" className="font-display text-lg font-bold text-slate-900">
              Reschedule Visit ({rescheduleAppt.visitId})
            </h1>
            <p className="text-xs text-slate-500">
              Reschedules used: {rescheduleAppt.rescheduleCount || 0} of 2 allowed.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="resched-date"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  New Date
                </label>
                <input
                  id="resched-date"
                  type="date"
                  required
                  value={newSlotDate}
                  onChange={(e) => setNewSlotDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="resched-time"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Preferred Slot
                </label>
                <select
                  id="resched-time"
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  {[
                    "09:30 AM",
                    "10:30 AM",
                    "11:30 AM",
                    "02:30 PM",
                    "04:00 PM",
                    "05:30 PM",
                    "07:00 PM",
                  ].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label
                htmlFor="resched-reason"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Reason for rescheduling (logged)
              </label>
              <input
                id="resched-reason"
                type="text"
                required
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                placeholder="e.g. Work conflict"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setRescheduleAppt(null)}
                className="px-4 py-2 rounded-full border border-slate-300 text-xs font-semibold"
              >
                Keep Current Slot
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-primary text-white text-xs font-semibold"
              >
                Confirm Reschedule
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Cancel <dialog> */}
      <dialog
        ref={cancelDialogRef}
        aria-labelledby="cancel-title"
        onClose={() => setCancelAppt(null)}
      >
        {cancelAppt && (
          <form
            onSubmit={handleConfirmCancel}
            className="bg-white rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <h1 id="cancel-title" className="font-display text-lg font-bold text-slate-900">
              Cancel Appointment?
            </h1>
            <p className="text-xs text-slate-600">
              Your slot with {cancelAppt.docData?.name} on{" "}
              {slotDateFormat(cancelAppt.slotDate)} will be released.
            </p>
            <div>
              <label
                htmlFor="cancel-reason"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Cancellation Reason (logged for audit)
              </label>
              <input
                id="cancel-reason"
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setCancelAppt(null)}
                className="px-4 py-2 rounded-full border border-slate-300 text-xs font-semibold"
              >
                Keep Appointment
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-semibold"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
};

export default MyAppointments;
