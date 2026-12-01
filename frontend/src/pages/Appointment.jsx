import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import RelatedDoctor from "../components/RelatedDoctor";
import { toast } from "react-toastify";
import axios from "axios";
import { ENV } from "../config/env";
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  HeartIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UploadIcon,
  UsersIcon,
  VideoIcon,
} from "../components/Icons";

const Appointment = () => {
  const { docId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    doctors,
    currencySymbol,
    backendUrl,
    token,
    getDoctorsData,
    userData,
    togglePreferredDoctor,
    getDepartmentMeta,
    normalizeDepartment,
  } = useContext(AppContext);

  const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  const [docInfo, setDocInfo] = useState(null);
  const [docSlots, setDocSlots] = useState([]);
  const [slotIndex, setSlotIndex] = useState(0);
  const [slotTime, setSlotTime] = useState("");
  const [slotView, setSlotView] = useState("calendar"); // 'calendar' | 'list'

  // Parameter-driven booking state
  const [mode, setMode] = useState(
    searchParams.get("mode") === "Video" ? "Video" : "In-Clinic"
  );
  const [duration, setDuration] = useState(30);
  const [isBundlePack, setIsBundlePack] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("self");

  // Live quote from server (or local estimate when logged out)
  const [quote, setQuote] = useState(null);
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [holdExpiresAt, setHoldExpiresAt] = useState(null);

  // Department-specific intake & report uploads
  const [symptoms, setSymptoms] = useState("");
  const [durationOfSymptoms, setDurationOfSymptoms] = useState("");
  const [allergies, setAllergies] = useState("");
  const [medications, setMedications] = useState("");
  const [deptAnswers, setDeptAnswers] = useState({});
  const [uploadedReports, setUploadedReports] = useState([]);
  const [uploadingReport, setUploadingReport] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [payOption, setPayOption] = useState("razorpay"); // 'razorpay' | 'later'

  useEffect(() => {
    const found = doctors.find((doc) => doc._id === docId);
    setDocInfo(found || null);
    if (found) {
      const meta = getDepartmentMeta(found.department || found.speciality);
      setDuration(meta.defaultDuration || 30);
    }
  }, [doctors, docId]);

  const deptMeta = useMemo(
    () => getDepartmentMeta(docInfo?.department || docInfo?.speciality),
    [docInfo]
  );

  // Dynamic slot generation respecting doctor schedule, breaks, leaveDates & booked slots
  useEffect(() => {
    if (!docInfo) return;
    const schedule = docInfo.schedule || {};
    const startHour = schedule.startHour ?? 9;
    const endHour = schedule.endHour ?? 20;
    const stepMinutes = schedule.slotDuration || 30;
    const leaveDates = new Set(schedule.leaveDates || []);
    const bookedMap = docInfo.slots_booked || {};

    const today = new Date();
    const allDays = [];

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() + i);

      const dayNum = currentDate.getDate();
      const monthNum = currentDate.getMonth() + 1;
      const yearNum = currentDate.getFullYear();
      const slotDate = `${dayNum}_${monthNum}_${yearNum}`;

      if (leaveDates.has(slotDate)) {
        allDays.push({ dateObj: new Date(currentDate), slotDate, slots: [] });
        continue;
      }

      const endTime = new Date(currentDate);
      endTime.setHours(endHour, 0, 0, 0);

      if (i === 0) {
        const nextHour = Math.max(startHour, currentDate.getHours() + 1);
        currentDate.setHours(nextHour, 0, 0, 0);
      } else {
        currentDate.setHours(startHour, 0, 0, 0);
      }

      const timeSlots = [];
      while (currentDate < endTime) {
        const hh24 = currentDate.getHours();
        const mm = currentDate.getMinutes();
        const timeStr24 = `${String(hh24).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;

        // Skip configured break window (e.g. 13:00-14:00)
        const inBreak =
          schedule.breakStart &&
          schedule.breakEnd &&
          timeStr24 >= schedule.breakStart &&
          timeStr24 < schedule.breakEnd;

        const formattedTime = currentDate.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

        const isBooked =
          bookedMap[slotDate] && bookedMap[slotDate].includes(formattedTime);

        if (!inBreak && !isBooked) {
          timeSlots.push({
            datetime: new Date(currentDate),
            time: formattedTime,
            slotDate,
          });
        }
        currentDate.setMinutes(currentDate.getMinutes() + stepMinutes);
      }
      allDays.push({ dateObj: new Date(today.getFullYear(), today.getMonth(), today.getDate() + i), slotDate, slots: timeSlots });
    }
    setDocSlots(allDays);
  }, [docInfo]);

  // Fetch live quote when parameters change
  useEffect(() => {
    if (!docInfo) return;
    const base = Number(docInfo.fees) || 500;
    const seniorityMult =
      docInfo.seniority === "Lead Specialist"
        ? 1.15
        : docInfo.seniority === "Senior Consultant"
        ? 1.08
        : 1;
    const durMult =
      duration === 15 ? 0.75 : duration === 45 ? 1.35 : duration === 60 ? 1.65 : 1;
    const modeAdj = mode === "Video" ? -Math.round(base * 0.1) : 0;
    const perSession = Math.max(
      100,
      Math.round(base * seniorityMult * durMult + modeAdj)
    );
    const sessions = isBundlePack && deptMeta.bundleEligible ? 5 : 1;
    const gross = perSession * sessions;
    const discountAmount =
      sessions > 1 ? Math.round(gross * 0.15) : 0;
    const net = gross - discountAmount;
    const taxAmount = Math.round(net * 0.05);

    const localEstimate = {
      baseFee: base,
      modeAdjustment: modeAdj,
      sessionSubtotal: perSession,
      bundleSessions: sessions,
      grossAmount: gross,
      discountType:
        sessions > 1 ? "5-Session Care Bundle (15% off)" : "None",
      discountAmount,
      taxAmount,
      totalAmount: net + taxAmount,
    };

    if (!token) {
      setQuote(localEstimate);
      return;
    }

    axios
      .post(
        backendUrl + "/api/user/quote",
        { docId, mode, duration, isBundlePack },
        { headers: { token } }
      )
      .then(({ data }) => {
        if (data.success) {
          setQuote(data.pricing);
          setIsFollowUp(Boolean(data.isFollowUp));
        } else {
          setQuote(localEstimate);
        }
      })
      .catch(() => setQuote(localEstimate));
  }, [docInfo, mode, duration, isBundlePack, token, docId]);

  const handleSelectSlot = async (timeStr, slotDate) => {
    setSlotTime(timeStr);
    if (!token) return;
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/hold-slot",
        { docId, slotDate, slotTime: timeStr },
        { headers: { token } }
      );
      if (data.success) {
        setHoldExpiresAt(new Date(data.expiresAt));
      } else {
        toast.warn(data.message);
      }
    } catch {
      // ignore hold network error
    }
  };

  const handleReportUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!token) {
      toast.warn("Please sign in first to attach reports");
      return navigate("/login");
    }
    setUploadingReport(true);
    try {
      const formData = new FormData();
      formData.append("report", file);
      const { data } = await axios.post(
        backendUrl + "/api/user/upload-report",
        formData,
        { headers: { token } }
      );
      if (data.success) {
        setUploadedReports((prev) => [...prev, data.report]);
        toast.success(`Attached ${file.name}`);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingReport(false);
    }
  };

  const bookAppointment = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.warn("Please sign in to confirm your booking");
      return navigate("/login");
    }
    const dayEntry = docSlots[slotIndex];
    if (!dayEntry || !slotTime) {
      return toast.error("Please select an available date and time slot");
    }
    if (!symptoms.trim()) {
      return toast.error("Please describe your primary symptoms in the intake form");
    }

    const chosenMember =
      selectedMemberId !== "self"
        ? (userData?.familyMembers || []).find((m) => m._id === selectedMemberId)
        : null;

    const patientFor = chosenMember
      ? {
          isDependent: true,
          memberId: chosenMember._id,
          name: chosenMember.name,
          relation: chosenMember.relation,
          dob: chosenMember.dob,
          gender: chosenMember.gender,
        }
      : { isDependent: false, relation: "Self" };

    setBookingBusy(true);
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/book-appointment",
        {
          docId,
          slotDate: dayEntry.slotDate,
          slotTime,
          mode,
          duration,
          isBundlePack,
          patientFor,
          intake: {
            symptoms,
            durationOfSymptoms,
            allergies,
            medications,
            departmentAnswers: deptAnswers,
          },
          uploadedReports,
        },
        { headers: { token } }
      );

      if (data.success) {
        getDoctorsData();
        if (payOption === "razorpay" && data.appointmentId) {
          if (!window.Razorpay) {
            await new Promise((resolve) => {
              const s = document.createElement("script");
              s.src = ENV.RAZORPAY_SCRIPT_URL;
              s.onload = () => resolve(true);
              s.onerror = () => resolve(false);
              document.body.appendChild(s);
            });
          }
          const orderRes = await axios.post(
            backendUrl + "/api/user/payment-razorpay",
            { appointmentId: data.appointmentId },
            { headers: { token } }
          );
          if (orderRes.data.success && window.Razorpay) {
            const options = {
              key: orderRes.data.key || ENV.RAZORPAY_KEY_ID,
              amount: orderRes.data.order.amount,
              currency: orderRes.data.order.currency,
              name: ENV.CLINIC_NAME,
              description: `Visit ${data.visitId || ""} Consultation`,
              order_id: orderRes.data.order.id,
              receipt: orderRes.data.order.receipt,
              handler: async (response) => {
                try {
                  const verifyRes = await axios.post(
                    backendUrl + "/api/user/verifyRazorpay",
                    {
                      razorpay_order_id: response.razorpay_order_id,
                      razorpay_payment_id: response.razorpay_payment_id,
                      razorpay_signature: response.razorpay_signature,
                      appointmentId: data.appointmentId,
                    },
                    { headers: { token } }
                  );
                  if (verifyRes.data.success) {
                    toast.success("Payment received! Appointment confirmed.");
                  } else {
                    toast.error(verifyRes.data.message);
                  }
                } catch (err) {
                  toast.error(err.message);
                }
                navigate("/my-appointments");
              },
              modal: {
                ondismiss: () => {
                  toast.info("Booking saved — you can pay anytime from My Visits.");
                  navigate("/my-appointments");
                },
              },
              prefill: {
                name: userData?.name || "",
                email: userData?.email || "",
              },
              theme: { color: "#0F766E" },
            };
            const rzp = new window.Razorpay(options);
            rzp.open();
            return;
          }
        }
        toast.success(`Booked! Visit ID: ${data.visitId || "Confirmed"}`);
        navigate("/my-appointments");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBookingBusy(false);
    }
  };

  if (!docInfo) {
    return (
      <div className="py-16 text-center text-slate-500">
        Loading specialist profile...
      </div>
    );
  }

  const isPreferred = (userData?.preferredDoctors || []).includes(docInfo._id);
  const deptLabel = docInfo.department || normalizeDepartment(docInfo.speciality);

  return (
    <div className="py-8 space-y-8">
      {/* Doctor Hero Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 lg:col-span-3">
          <img
            src={docInfo.image}
            alt={docInfo.name}
            className="w-full aspect-square object-cover object-top rounded-2xl bg-slate-100"
          />
        </div>
        <div className="md:col-span-8 lg:col-span-9 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary-light text-primary">
                {deptLabel}
              </span>
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                {docInfo.seniority || "Consultant"}
              </span>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  docInfo.available
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {docInfo.available ? "Accepting Bookings" : "Currently Unavailable"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => togglePreferredDoctor(docInfo._id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
                isPreferred
                  ? "border-rose-300 bg-rose-50 text-rose-600"
                  : "border-slate-200 text-slate-600 hover:border-rose-300"
              }`}
            >
              <HeartIcon className="w-4 h-4" filled={isPreferred} />
              {isPreferred ? "Saved Doctor" : "Save Doctor"}
            </button>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {docInfo.name}
          </h1>
          <p className="text-sm text-slate-600">
            {docInfo.degree} • {docInfo.experience} experience
          </p>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            {docInfo.about}
          </p>
          {docInfo.address?.line1 && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
              <MapPinIcon className="w-4 h-4 text-primary" />
              {docInfo.address.line1} {docInfo.address.line2}
            </p>
          )}
        </div>
      </div>

      {/* Main Booking Engine + Live Pricing */}
      <form
        onSubmit={bookAppointment}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Consultation Parameters */}
          <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-900">
              1. Configure Consultation
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Consultation Mode
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {["In-Clinic", "Video"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border text-xs font-semibold transition ${
                        mode === m
                          ? "bg-primary text-white border-primary shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-white"
                      }`}
                    >
                      {m === "Video" ? (
                        <VideoIcon className="w-4 h-4" />
                      ) : (
                        <MapPinIcon className="w-4 h-4" />
                      )}
                      {m === "Video" ? "Video Consult" : "In-Clinic"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Session Duration
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(deptMeta.durations || [15, 30, 45]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDuration(d)}
                      className={`flex items-center justify-center gap-1 py-3 rounded-xl border text-xs font-semibold transition ${
                        duration === d
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-white"
                      }`}
                    >
                      <ClockIcon className="w-3.5 h-3.5" />
                      {d} min
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Book for Self or Saved Dependent */}
            {token && (
              <div className="pt-2">
                <label
                  htmlFor="booking-patient-for"
                  className="block text-xs font-semibold text-slate-700 mb-2"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <UsersIcon className="w-4 h-4 text-primary" />
                    Booking For (Family Profiles)
                  </span>
                </label>
                <select
                  id="booking-patient-for"
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full sm:w-80 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="self">
                    Myself ({userData?.name || "Primary Account"})
                  </option>
                  {(userData?.familyMembers || []).map((mem) => (
                    <option key={mem._id} value={mem._id}>
                      {mem.name} ({mem.relation})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Bundle Pack option for Physiotherapy / Mental Wellness */}
            {deptMeta.bundleEligible && (
              <label className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBundlePack}
                  onChange={(e) => setIsBundlePack(e.target.checked)}
                  className="mt-0.5 accent-primary w-4 h-4"
                />
                <div className="text-xs">
                  <p className="font-bold text-amber-900">
                    Book 5-Session {deptLabel} Care Bundle (Save 15%)
                  </p>
                  <p className="text-amber-800 mt-0.5">
                    Lock in 5 structured sessions at a 15% multi-session discount.
                  </p>
                </div>
              </label>
            )}
          </section>

          {/* Step 2: Slot Picker (Calendar + List Views + Hold Lock) */}
          <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Pick Date & Time Slot
                </h2>
                {holdExpiresAt && (
                  <p className="text-xs text-teal-700 font-medium mt-0.5">
                    Slot held for you until{" "}
                    {holdExpiresAt.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    to prevent double-booking.
                  </p>
                )}
              </div>

              <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs font-semibold">
                {["calendar", "list"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSlotView(v)}
                    className={`px-3 py-1.5 rounded-lg capitalize transition ${
                      slotView === v
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    {v} view
                  </button>
                ))}
              </div>
            </div>

            {slotView === "calendar" ? (
              <>
                <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                  {docSlots.map((dayItem, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSlotIndex(idx);
                        setSlotTime("");
                      }}
                      className={`min-w-[74px] py-3 px-2 rounded-2xl border text-center transition flex-shrink-0 ${
                        slotIndex === idx
                          ? "bg-primary text-white border-primary shadow-sm"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-white"
                      }`}
                    >
                      <p className="text-[11px] font-bold">
                        {daysOfWeek[dayItem.dateObj.getDay()]}
                      </p>
                      <p className="text-lg font-display font-bold">
                        {dayItem.dateObj.getDate()}
                      </p>
                      <p className="text-[10px] opacity-80">
                        {dayItem.slots.length} open
                      </p>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(docSlots[slotIndex]?.slots || []).length === 0 ? (
                    <p className="text-xs text-slate-500 py-3">
                      No remaining open slots for this date. Please try another day.
                    </p>
                  ) : (
                    docSlots[slotIndex].slots.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectSlot(s.time, s.slotDate)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                          slotTime === s.time
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-200 hover:border-primary"
                        }`}
                      >
                        {s.time}
                      </button>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
                {docSlots.map((dayItem, dIdx) =>
                  dayItem.slots.slice(0, 8).map((s, sIdx) => {
                    const selected = slotIndex === dIdx && slotTime === s.time;
                    return (
                      <div
                        key={`${dIdx}-${sIdx}`}
                        className="flex items-center justify-between px-4 py-3 text-xs hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-3">
                          <CalendarIcon className="w-4 h-4 text-primary" />
                          <span className="font-semibold text-slate-800">
                            {dayItem.dateObj.toDateString()}
                          </span>
                          <span className="text-slate-600">{s.time}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSlotIndex(dIdx);
                            handleSelectSlot(s.time, s.slotDate);
                          }}
                          className={`px-3.5 py-1.5 rounded-full font-semibold ${
                            selected
                              ? "bg-primary text-white"
                              : "bg-slate-100 text-slate-800 hover:bg-primary-light"
                          }`}
                        >
                          {selected ? "Selected" : "Choose"}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>

          {/* Step 3: Department-Specific Intake Form & Report Uploads */}
          <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-sm">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                3. {deptLabel} Intake & Medical Reports
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Shared confidentially with {docInfo.name} before your visit starts.
              </p>
            </div>

            <div>
              <label
                htmlFor="intake-symptoms"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Reason for visit / Primary symptoms <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="intake-symptoms"
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                required
                placeholder="Describe symptoms, severity, or follow-up reason..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="intake-duration"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Symptom duration
                </label>
                <input
                  id="intake-duration"
                  type="text"
                  value={durationOfSymptoms}
                  onChange={(e) => setDurationOfSymptoms(e.target.value)}
                  placeholder="e.g. 3 days"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="intake-allergies"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Known allergies
                </label>
                <input
                  id="intake-allergies"
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="e.g. Penicillin / None"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="intake-meds"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Current medications
                </label>
                <input
                  id="intake-meds"
                  type="text"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Department-specific prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {(deptMeta.intakePrompts || []).map((prompt) => (
                <div key={prompt.key}>
                  <label
                    htmlFor={`dept-${prompt.key}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {prompt.label}
                  </label>
                  <input
                    id={`dept-${prompt.key}`}
                    type="text"
                    value={deptAnswers[prompt.key] || ""}
                    onChange={(e) =>
                      setDeptAnswers((prev) => ({
                        ...prev,
                        [prompt.key]: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              ))}
            </div>

            {/* Report Upload (PDF, JPG, PNG) */}
            <div className="pt-2">
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Attach Lab Reports / Images (PDF, JPG, PNG)
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  <UploadIcon className="w-4 h-4 text-primary" />
                  {uploadingReport ? "Uploading..." : "Upload Report"}
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/jpg"
                    onChange={handleReportUpload}
                    className="sr-only"
                    disabled={uploadingReport}
                  />
                </label>
                {uploadedReports.map((r, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs"
                  >
                    <CheckCircleIcon className="w-3.5 h-3.5" />
                    {r.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Live Pricing & Checkout Summary */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-md lg:sticky lg:top-24 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Live Fee Summary
            </h2>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700">
              Tax-Inclusive
            </span>
          </div>

          {isFollowUp && !isBundlePack && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              25% Follow-up Window Discount automatically applied!
            </div>
          )}

          <div className="space-y-2.5 text-sm text-slate-600 border-t border-b border-slate-100 py-4">
            <div className="flex justify-between">
              <span>
                {mode} ({duration}m
                {quote?.bundleSessions > 1 ? ` × ${quote.bundleSessions}` : ""})
              </span>
              <span className="font-semibold text-slate-900">
                {currencySymbol}
                {quote?.grossAmount ?? docInfo.fees}
              </span>
            </div>

            {quote?.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>{quote.discountType}</span>
                <span>
                  -{currencySymbol}
                  {quote.discountAmount}
                </span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Healthcare GST / Tax (5%)</span>
              <span className="font-medium text-slate-800">
                {currencySymbol}
                {quote?.taxAmount ?? 0}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">Total Payable</span>
            <span className="font-display text-2xl font-extrabold text-primary">
              {currencySymbol}
              {quote?.totalAmount ?? docInfo.fees}
            </span>
          </div>

          <div className="text-xs text-slate-500 space-y-1 bg-slate-50 p-3 rounded-2xl">
            <p>
              <strong>Slot:</strong>{" "}
              {docSlots[slotIndex]?.dateObj
                ? `${docSlots[slotIndex].dateObj.toDateString()}`
                : "-"}{" "}
              {slotTime ? `at ${slotTime}` : "(pick a time)"}
            </p>
            <p className="flex items-center gap-1 text-teal-700">
              <ShieldCheckIcon className="w-3.5 h-3.5" />
              Free reschedule up to 2h prior (max 2 times)
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-700">Payment Option</p>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <label
                className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
                  payOption === "razorpay"
                    ? "border-primary bg-teal-50/60 text-slate-900 font-semibold"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="payOption"
                  checked={payOption === "razorpay"}
                  onChange={() => setPayOption("razorpay")}
                  className="accent-primary"
                />
                <span>Pay Online Now (Razorpay • UPI / Card)</span>
              </label>
              <label
                className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
                  payOption === "later"
                    ? "border-primary bg-teal-50/60 text-slate-900 font-semibold"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="payOption"
                  checked={payOption === "later"}
                  onChange={() => setPayOption("later")}
                  className="accent-primary"
                />
                <span>Book Now & Pay Later / At Clinic</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={bookingBusy || !docInfo.available}
            className="w-full py-3.5 rounded-full bg-primary hover:bg-primary-dark text-white font-semibold text-sm shadow-sm transition disabled:opacity-60"
          >
            {bookingBusy
              ? "Processing..."
              : payOption === "razorpay"
              ? `Book & Pay Online (${currencySymbol}${quote?.totalAmount ?? docInfo.fees})`
              : `Confirm Booking (${currencySymbol}${quote?.totalAmount ?? docInfo.fees})`}
          </button>
        </aside>
      </form>

      <RelatedDoctor docId={docId} speciality={docInfo.speciality} />
    </div>
  );
};

export default Appointment;
