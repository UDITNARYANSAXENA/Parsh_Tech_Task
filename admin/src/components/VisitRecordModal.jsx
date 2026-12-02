import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  CheckCircleIcon,
  DownloadIcon,
  PlusIcon,
  ShieldCheckIcon,
  XIcon,
} from "./Icons";

const VisitRecordModal = ({
  open,
  onClose,
  appointment,
  backendUrl,
  role = "doctor", // 'doctor' | 'admin'
  token,
  onUpdated,
  initialTab = "notes",
}) => {
  const dialogRef = useRef(null);
  const [activeTab, setActiveTab] = useState(initialTab); // 'notes' | 'profile' | 'versions' | 'audit'
  const [saving, setSaving] = useState(false);
  const [patientProfile, setPatientProfile] = useState(null);
  const [visitHistory, setVisitHistory] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [vitals, setVitals] = useState({
    bp: "",
    pulse: "",
    temp: "",
    spo2: "",
    weight: "",
  });
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [findings, setFindings] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [plan, setPlan] = useState("");
  const [followUpDays, setFollowUpDays] = useState(0);
  const [staffNotes, setStaffNotes] = useState("");
  const [prescriptions, setPrescriptions] = useState([]);
  const [markPaymentPaid, setMarkPaymentPaid] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  useEffect(() => {
    if (!appointment) return;
    const rec = appointment.visitRecord || {};
    setVitals(
      rec.vitals || { bp: "", pulse: "", temp: "", spo2: "", weight: "" }
    );
    setChiefComplaint(
      rec.chiefComplaint || appointment.intake?.symptoms || ""
    );
    setFindings(rec.findings || "");
    setDiagnosis(rec.diagnosis || "");
    setPlan(rec.plan || "");
    setFollowUpDays(rec.followUpDays || 0);
    setStaffNotes(rec.staffNotes || "");
    setPrescriptions(
      Array.isArray(rec.prescriptions) ? rec.prescriptions : []
    );
    setMarkPaymentPaid(Boolean(appointment.payment));
    setActiveTab(initialTab || "notes");
    setPatientProfile(appointment.userData || null);
    setVisitHistory([]);

    if (role === "doctor" && appointment.userId && appointment.docId) {
      setLoadingProfile(true);
      axios
        .post(
          backendUrl + "/api/doctor/patient-profile",
          { docId: appointment.docId, userId: appointment.userId },
          { headers: { dToken: token } }
        )
        .then(({ data }) => {
          if (data.success) {
            setPatientProfile(data.patient);
            setVisitHistory(data.visitHistory || []);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingProfile(false));
    }
  }, [appointment, initialTab]);

  const addMedicineRow = () => {
    setPrescriptions((prev) => [
      ...prev,
      { medicine: "", dosage: "", frequency: "", duration: "", instructions: "" },
    ]);
  };

  const updateMedicineRow = (idx, field, val) => {
    setPrescriptions((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const removeMedicineRow = (idx) => {
    setPrescriptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (role !== "doctor") return;
    setSaving(true);
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/update-visit-record",
        {
          docId: appointment.docId,
          appointmentId: appointment._id,
          markPaymentPaid,
          visitRecord: {
            vitals,
            chiefComplaint,
            findings,
            diagnosis,
            plan,
            followUpDays: Number(followUpDays || 0),
            prescriptions: prescriptions.filter((p) => p.medicine.trim()),
            staffNotes,
          },
        },
        { headers: { dToken: token } }
      );
      if (data.success) {
        toast.success(data.message);
        onUpdated?.(data.appointment);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOff = async () => {
    if (role !== "doctor") return;
    setSaving(true);
    try {
      // Save latest edits first, then sign off
      await axios.post(
        backendUrl + "/api/doctor/update-visit-record",
        {
          docId: appointment.docId,
          appointmentId: appointment._id,
          markPaymentPaid,
          visitRecord: {
            vitals,
            chiefComplaint,
            findings,
            diagnosis,
            plan,
            followUpDays: Number(followUpDays || 0),
            prescriptions: prescriptions.filter((p) => p.medicine.trim()),
            staffNotes,
          },
        },
        { headers: { dToken: token } }
      );

      const { data } = await axios.post(
        backendUrl + "/api/doctor/sign-off-prescription",
        {
          docId: appointment.docId,
          appointmentId: appointment._id,
          completeVisit: true,
        },
        { headers: { dToken: token } }
      );
      if (data.success) {
        toast.success(data.message);
        onUpdated?.(data.appointment);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = async (type = "prescription") => {
    try {
      const endpoint =
        role === "admin"
          ? `/api/admin/${type}-pdf/${appointment._id}`
          : `/api/doctor/prescription-pdf/${appointment._id}`;
      const headers = role === "admin" ? { aToken: token } : { dToken: token };
      const res = await axios.get(backendUrl + endpoint, {
        headers,
        responseType: "blob",
      });
      const disposition = res.headers["content-disposition"] || "";
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match
        ? match[1]
        : `${appointment.visitId || appointment._id}_${type}.pdf`;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download PDF");
    }
  };

  if (!open || !appointment) return null;

  const isDoctor = role === "doctor";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="clinical-record-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      className="rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh]"
    >
      <div className="flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300">
                {appointment.visitId || String(appointment._id).slice(-6)}
              </span>
              <span className="text-xs text-slate-300">
                {appointment.department || appointment.docData?.speciality} •{" "}
                {appointment.mode || "In-Clinic"}
              </span>
            </div>
            <h1 id="clinical-record-title" className="font-display text-lg font-bold mt-1">
              Patient Record: {appointment.patientFor?.isDependent ? `${appointment.patientFor.name} (${appointment.patientFor.relation})` : appointment.userData?.name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadPdf("prescription")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              <DownloadIcon className="w-3.5 h-3.5" /> Rx PDF
            </button>
            {role === "admin" && (
              <button
                type="button"
                onClick={() => downloadPdf("invoice")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >
                <DownloadIcon className="w-3.5 h-3.5" /> Invoice PDF
              </button>
            )}
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label="Close record"
              className="p-2 rounded-xl hover:bg-slate-800"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-nav Tabs */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex gap-2">
            {[
              { id: "notes", label: "Clinical Notes & Rx" },
              { id: "profile", label: "Patient Profile & History" },
              {
                id: "versions",
                label: `Note Versions (v${appointment.noteVersions?.length || 0})`,
              },
              {
                id: "audit",
                label: `Audit Log (${appointment.auditLog?.length || 0})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-full font-semibold transition ${
                  activeTab === t.id
                    ? "bg-primary text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-semibold ${
              appointment.prescriptionSignedOff
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            {appointment.prescriptionSignedOff
              ? `Signed Off by ${appointment.signedOffBy}`
              : "Release Gate Locked (Unsigned)"}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "notes" && (
            <form onSubmit={handleSaveRecord} className="space-y-5 text-sm">
              {/* Patient Intake Summary & Uploaded Reports */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Patient Intake & Attached Reports
                </p>
                <p className="text-slate-700">
                  <strong>Symptoms:</strong>{" "}
                  {appointment.intake?.symptoms || "None provided"} •{" "}
                  <strong>Duration:</strong>{" "}
                  {appointment.intake?.durationOfSymptoms || "-"} •{" "}
                  <strong>Allergies:</strong>{" "}
                  {appointment.intake?.allergies || "None"}
                </p>
                {(appointment.uploadedReports || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {appointment.uploadedReports.map((rep, idx) => (
                      <a
                        key={idx}
                        href={
                          rep.url?.startsWith("http")
                            ? rep.url
                            : `${backendUrl}${rep.url}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-slate-300 text-primary font-semibold hover:underline"
                      >
                        <DownloadIcon className="w-3 h-3" /> {rep.name}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Vitals */}
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Vitals
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { key: "bp", label: "BP (mmHg)", ph: "120/80" },
                    { key: "pulse", label: "Pulse (bpm)", ph: "72" },
                    { key: "temp", label: "Temp (°F)", ph: "98.6" },
                    { key: "spo2", label: "SpO2 (%)", ph: "99%" },
                    { key: "weight", label: "Weight (kg)", ph: "68" },
                  ].map((v) => (
                    <div key={v.key}>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        {v.label}
                      </label>
                      <input
                        type="text"
                        disabled={!isDoctor}
                        placeholder={v.ph}
                        value={vitals[v.key] || ""}
                        onChange={(e) =>
                          setVitals((prev) => ({
                            ...prev,
                            [v.key]: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Structured Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Chief Complaint
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isDoctor}
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Clinical Findings
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isDoctor}
                    value={findings}
                    onChange={(e) => setFindings(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Diagnosis
                  </label>
                  <input
                    type="text"
                    disabled={!isDoctor}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Recommended Follow-Up (Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!isDoctor}
                    value={followUpDays}
                    onChange={(e) => setFollowUpDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Treatment Plan & Patient Advice
                </label>
                <textarea
                  rows={2}
                  disabled={!isDoctor}
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
                />
              </div>

              {/* Prescriptions Builder */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Prescriptions
                  </p>
                  {isDoctor && (
                    <button
                      type="button"
                      onClick={addMedicineRow}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold"
                    >
                      <PlusIcon className="w-3.5 h-3.5" /> Add Medicine
                    </button>
                  )}
                </div>

                {prescriptions.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No medicines added yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {prescriptions.map((med, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 items-center"
                      >
                        <input
                          type="text"
                          disabled={!isDoctor}
                          placeholder="Medicine name"
                          value={med.medicine}
                          onChange={(e) =>
                            updateMedicineRow(i, "medicine", e.target.value)
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          disabled={!isDoctor}
                          placeholder="Dosage (500mg)"
                          value={med.dosage}
                          onChange={(e) =>
                            updateMedicineRow(i, "dosage", e.target.value)
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          disabled={!isDoctor}
                          placeholder="1-0-1"
                          value={med.frequency}
                          onChange={(e) =>
                            updateMedicineRow(i, "frequency", e.target.value)
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          disabled={!isDoctor}
                          placeholder="5 days"
                          value={med.duration}
                          onChange={(e) =>
                            updateMedicineRow(i, "duration", e.target.value)
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          disabled={!isDoctor}
                          placeholder="After food"
                          value={med.instructions}
                          onChange={(e) =>
                            updateMedicineRow(i, "instructions", e.target.value)
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        {isDoctor && (
                          <button
                            type="button"
                            onClick={() => removeMedicineRow(i)}
                            className="sm:col-span-1 text-rose-600 text-xs font-bold"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Internal Staff Notes */}
              <div>
                <label className="text-xs font-semibold text-amber-900 block mb-1">
                  Internal Staff Notes (Never visible to patient)
                </label>
                <textarea
                  rows={2}
                  disabled={!isDoctor}
                  value={staffNotes}
                  onChange={(e) => setStaffNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 text-xs disabled:bg-slate-100"
                />
              </div>

              {isDoctor && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markPaymentPaid}
                      onChange={(e) => setMarkPaymentPaid(e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                    Confirm Payment Received (₹{appointment.amount})
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      {saving ? "Saving..." : "Save Version"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSignOff}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold shadow-sm"
                    >
                      <CheckCircleIcon className="w-4 h-4" />
                      Sign Off & Release Rx
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

          {activeTab === "profile" && (
            <div className="space-y-5 text-xs sm:text-sm">
              {loadingProfile ? (
                <p className="text-slate-500">Loading patient profile...</p>
              ) : (
                <>
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-5 items-start">
                    <img
                      src={patientProfile?.image || appointment.userData?.image}
                      alt={patientProfile?.name || "Patient"}
                      className="w-20 h-20 rounded-2xl object-cover bg-white border border-slate-200 flex-shrink-0"
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {patientProfile?.name || appointment.userData?.name}
                        </h2>
                        {appointment.patientFor?.isDependent && (
                          <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold">
                            Booking For: {appointment.patientFor.name} ({appointment.patientFor.relation})
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-700">
                        <p>
                          <strong>Email:</strong>{" "}
                          {patientProfile?.email || appointment.userData?.email || "-"}
                        </p>
                        <p>
                          <strong>Phone:</strong>{" "}
                          {patientProfile?.phone || appointment.userData?.phone || "-"}
                        </p>
                        <p>
                          <strong>Gender:</strong>{" "}
                          {appointment.patientFor?.isDependent
                            ? appointment.patientFor.gender || "-"
                            : patientProfile?.gender || appointment.userData?.gender || "-"}
                        </p>
                        <p>
                          <strong>Date of Birth:</strong>{" "}
                          {appointment.patientFor?.isDependent
                            ? appointment.patientFor.dob || "-"
                            : patientProfile?.dob || appointment.userData?.dob || "-"}
                        </p>
                        <p className="sm:col-span-2">
                          <strong>Address:</strong>{" "}
                          {[
                            patientProfile?.address?.line1 || appointment.userData?.address?.line1,
                            patientProfile?.address?.line2 || appointment.userData?.address?.line2,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Not provided"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Visit History With You ({visitHistory.length || 1})
                    </p>
                    {(visitHistory.length > 0 ? visitHistory : [appointment]).map((v) => (
                      <div
                        key={v._id}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {v.visitId || String(v._id).slice(-6)} • {v.slotDate?.replaceAll("_", "/")} at {v.slotTime}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            Mode: {v.mode || "In-Clinic"} • Diagnosis:{" "}
                            {v.visitRecord?.diagnosis || v.intake?.symptoms || "Pending notes"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold ${
                              v.payment
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {v.payment ? "Paid" : "Pending"}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                            {v.cancelled ? "Cancelled" : v.isCompleted ? "Completed" : v.pipelineStatus || "Requested"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "versions" && (
            <div className="space-y-3 text-xs">
              {(appointment.noteVersions || []).length === 0 ? (
                <p className="text-slate-500">No note versions saved yet.</p>
              ) : (
                appointment.noteVersions
                  .slice()
                  .reverse()
                  .map((v) => (
                    <div
                      key={v.version}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5"
                    >
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>Version v{v.version}</span>
                        <span className="text-slate-500 font-normal">
                          {new Date(v.savedAt).toLocaleString()} • {v.savedBy}
                        </span>
                      </div>
                      <p>
                        <strong>Complaint:</strong>{" "}
                        {v.snapshot?.chiefComplaint || "-"}
                      </p>
                      <p>
                        <strong>Diagnosis:</strong>{" "}
                        {v.snapshot?.diagnosis || "-"}
                      </p>
                      <p>
                        <strong>Plan:</strong> {v.snapshot?.plan || "-"}
                      </p>
                      <p>
                        <strong>Medicines:</strong>{" "}
                        {(v.snapshot?.prescriptions || []).length} item(s)
                      </p>
                    </div>
                  ))
              )}
            </div>
          )}

          {activeTab === "audit" && (
            <div className="space-y-2 text-xs">
              {(appointment.auditLog || [])
                .slice()
                .reverse()
                .map((entry, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 flex items-start justify-between gap-4"
                  >
                    <div>
                      <span className="font-mono font-bold text-primary">
                        {entry.action}
                      </span>
                      <p className="text-slate-700 mt-0.5">{entry.details}</p>
                      <p className="text-[11px] text-slate-400">
                        Actor: {entry.actorName} ({entry.actorRole})
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};

export default VisitRecordModal;
