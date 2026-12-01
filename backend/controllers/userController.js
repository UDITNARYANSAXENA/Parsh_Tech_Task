import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Razorpay from "razorpay";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import slotHoldModel from "../models/slotHoldModel.js";
import {
  BOOKING_RULES,
  calculateDynamicPricing,
  generateVisitId,
  normalizeDepartment,
  parseSlotDateTime,
} from "../utils/clinicCatalog.js";
import { uploadAsset } from "../utils/uploadHelper.js";
import {
  generateInvoicePDF,
  generatePrescriptionPDF,
} from "../utils/pdfEngine.js";
import { sendOtpEmail } from "../utils/emailService.js";

const cleanEnvVal = (val = "") =>
  String(val).replace(/^['"]+|['"]+$/g, "").trim();

const getRazorpayClient = () => {
  const key_id = cleanEnvVal(process.env.RAZORPAY_KEY_ID);
  const key_secret = cleanEnvVal(process.env.RAZORPAY_KEY_SECRET);
  if (!key_id || !key_secret) return null;
  return new Razorpay({ key_id, key_secret });
};

const sanitizeForPatient = (apptDoc) => {
  const obj = apptDoc.toObject ? apptDoc.toObject() : { ...apptDoc };
  if (obj.visitRecord) {
    const { staffNotes, ...publicRecord } = obj.visitRecord;
    obj.visitRecord = publicRecord;
  }
  if (Array.isArray(obj.noteVersions)) {
    obj.noteVersions = obj.noteVersions.map((nv) => {
      const snap = { ...(nv.snapshot || {}) };
      delete snap.staffNotes;
      return { ...nv, snapshot: snap };
    });
  }
  return obj;
};

// API to register user
const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    if (!name || !password || !email) {
      return res.json({ success: false, message: "Missing Details" });
    }
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Enter a valid email" });
    }
    if (password.length < 8) {
      return res.json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const existing = await userModel.findOne({ email });
    if (existing) {
      return res.json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new userModel({ name, email, password: hashedPassword });
    const user = await newUser.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for user login
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User does not exist" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (isMatch) {
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid Credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Email OTP request (for Email/OTP login flow)
const requestOtp = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !validator.isEmail(email)) {
      return res.json({ success: false, message: "Enter a valid email" });
    }

    let user = await userModel.findOne({ email });
    if (!user) {
      const salt = await bcrypt.genSalt(10);
      const randomPass = await bcrypt.hash(
        Math.random().toString(36).slice(-12),
        salt
      );
      user = await new userModel({
        name: name || email.split("@")[0],
        email,
        password: randomPass,
      }).save();
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.otpCode = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save();

    const delivery = await sendOtpEmail({
      email: user.email,
      name: user.name,
      otp,
    });

    res.json({
      success: true,
      message:
        delivery.provider === "ethereal"
          ? "OTP email sent to test inbox (Ethereal)"
          : delivery.sent
          ? `OTP sent to ${user.email} via ${delivery.provider}`
          : "OTP generated",
      provider: delivery.provider,
      previewUrl: delivery.previewUrl || null,
      demoOtp: delivery.provider === "ethereal" || !delivery.sent ? otp : undefined,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const verifyOtpLogin = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    if (!user.otpCode || user.otpCode !== String(otp).trim()) {
      return res.json({ success: false, message: "Invalid OTP" });
    }
    if (Date.now() > (user.otpExpires || 0)) {
      return res.json({ success: false, message: "OTP has expired" });
    }
    user.otpCode = "";
    user.otpExpires = 0;
    user.isVerified = true;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get user profile data
const getProfile = async (req, res) => {
  try {
    const { userId } = req.body;
    const userData = await userModel.findById(userId).select("-password -otpCode");
    res.json({ success: true, userData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to update user profile
const updateProfile = async (req, res) => {
  try {
    const { userId, name, phone, address, dob, gender } = req.body;
    const imageFile = req.file;

    if (!name || !phone || !dob || !gender) {
      return res.json({ success: false, message: "Data Missing" });
    }

    await userModel.findByIdAndUpdate(userId, {
      name,
      phone,
      address: typeof address === "string" ? JSON.parse(address) : address,
      dob,
      gender,
    });

    if (imageFile) {
      const imageURL = await uploadAsset(imageFile, "pt-clinic/profiles");
      if (imageURL) {
        await userModel.findByIdAndUpdate(userId, { image: imageURL });
      }
    }

    res.json({ success: true, message: "Profile Updated" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Manage saved family members (dependents)
const manageFamilyMember = async (req, res) => {
  try {
    const { userId, action, member, memberId } = req.body;
    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    if (action === "add") {
      if (!member?.name || !member?.relation) {
        return res.json({
          success: false,
          message: "Member name and relation are required",
        });
      }
      user.familyMembers.push(member);
    } else if (action === "remove") {
      user.familyMembers = user.familyMembers.filter(
        (m) => String(m._id) !== String(memberId)
      );
    }
    await user.save();
    res.json({
      success: true,
      message: action === "remove" ? "Family member removed" : "Family member saved",
      familyMembers: user.familyMembers,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Toggle preferred doctor
const togglePreferredDoctor = async (req, res) => {
  try {
    const { userId, docId } = req.body;
    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    const exists = user.preferredDoctors.includes(docId);
    if (exists) {
      user.preferredDoctors = user.preferredDoctors.filter((id) => id !== docId);
    } else {
      user.preferredDoctors.push(docId);
    }
    await user.save();
    res.json({
      success: true,
      preferredDoctors: user.preferredDoctors,
      message: exists ? "Removed from preferred doctors" : "Saved to preferred doctors",
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Check follow-up eligibility helper
const checkFollowUpEligible = async (userId, docId, windowDays = 14) => {
  const cutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  const recentCompleted = await appointmentModel.findOne({
    userId,
    docId,
    cancelled: false,
    isCompleted: true,
    date: { $gte: cutoff },
  });
  return Boolean(recentCompleted);
};

// Live pricing quote endpoint
const getSlotQuote = async (req, res) => {
  try {
    const { userId, docId, mode = "In-Clinic", duration = 30, isBundlePack = false } =
      req.body;
    const docData = await doctorModel.findById(docId).select("-password");
    if (!docData) return res.json({ success: false, message: "Doctor not found" });

    const dept = docData.department || normalizeDepartment(docData.speciality);
    const isFollowUp = userId
      ? await checkFollowUpEligible(
          userId,
          docId,
          docData.followUpWindowDays || 14
        )
      : false;

    const pricing = calculateDynamicPricing({
      baseFee: docData.fees,
      seniority: docData.seniority || "Consultant",
      mode,
      duration,
      isFollowUp,
      isBundlePack,
      department: dept,
    });

    res.json({ success: true, pricing, isFollowUp, department: dept });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Short slot hold while patient completes booking/payment
const holdSlot = async (req, res) => {
  try {
    const { userId, docId, slotDate, slotTime } = req.body;
    const docData = await doctorModel.findById(docId);
    if (!docData || !docData.available) {
      return res.json({ success: false, message: "Doctor not available" });
    }

    const slotsBooked = docData.slots_booked || {};
    if (slotsBooked[slotDate]?.includes(slotTime)) {
      return res.json({ success: false, message: "Slot already booked" });
    }

    const existingHold = await slotHoldModel.findOne({
      docId,
      slotDate,
      slotTime,
      expiresAt: { $gt: new Date() },
    });

    if (existingHold && existingHold.userId !== String(userId)) {
      return res.json({
        success: false,
        message: "Slot is temporarily held by another patient",
      });
    }

    const expiresAt = new Date(Date.now() + BOOKING_RULES.HOLD_MINUTES * 60 * 1000);
    await slotHoldModel.findOneAndUpdate(
      { docId, slotDate, slotTime },
      { userId: String(userId), expiresAt },
      { upsert: true, new: true }
    );

    res.json({ success: true, expiresAt });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to book appointment
const bookAppointment = async (req, res) => {
  try {
    const {
      userId,
      docId,
      slotDate,
      slotTime,
      mode = "In-Clinic",
      duration = 30,
      isBundlePack = false,
      patientFor = { isDependent: false, relation: "Self" },
      intake = {},
      uploadedReports = [],
    } = req.body;

    if (!docId || !slotDate || !slotTime) {
      return res.json({
        success: false,
        message: "Please select a valid date and time slot",
      });
    }

    const docData = await doctorModel.findById(docId).select("-password");
    if (!docData) {
      return res.json({ success: false, message: "Doctor not found" });
    }
    if (!docData.available) {
      return res.json({ success: false, message: "Doctor not available" });
    }

    // Server-side minimum notice check
    const slotDt = parseSlotDateTime(slotDate, slotTime);
    if (slotDt) {
      const minsAhead = (slotDt.getTime() - Date.now()) / 60000;
      if (minsAhead < -15) {
        return res.json({
          success: false,
          message: "Selected time slot is in the past",
        });
      }
    }

    // Check active hold by another user
    const activeHold = await slotHoldModel.findOne({
      docId,
      slotDate,
      slotTime,
      expiresAt: { $gt: new Date() },
    });
    if (activeHold && activeHold.userId !== String(userId)) {
      return res.json({
        success: false,
        message: "This slot is currently held by another patient. Please pick another.",
      });
    }

    let slots_booked = docData.slots_booked || {};
    if (slots_booked[slotDate]) {
      if (slots_booked[slotDate].includes(slotTime)) {
        return res.json({ success: false, message: "Slot not available" });
      }
      slots_booked[slotDate].push(slotTime);
    } else {
      slots_booked[slotDate] = [slotTime];
    }

    const userData = await userModel.findById(userId).select("-password -otpCode");
    const docSnapshot = docData.toObject();
    delete docSnapshot.slots_booked;

    const department =
      docData.department || normalizeDepartment(docData.speciality);
    const isFollowUp = await checkFollowUpEligible(
      userId,
      docId,
      docData.followUpWindowDays || 14
    );

    const pricing = calculateDynamicPricing({
      baseFee: docData.fees,
      seniority: docData.seniority || "Consultant",
      mode,
      duration: Number(duration) || 30,
      isFollowUp,
      isBundlePack: Boolean(isBundlePack),
      department,
    });

    const visitId = generateVisitId();

    const appointmentData = {
      visitId,
      userId,
      docId,
      userData,
      docData: docSnapshot,
      department,
      mode,
      duration: Number(duration) || 30,
      patientFor: patientFor?.isDependent
        ? patientFor
        : {
            isDependent: false,
            name: userData.name,
            relation: "Self",
            dob: userData.dob,
            gender: userData.gender,
          },
      amount: pricing.totalAmount,
      pricing,
      slotTime,
      slotDate,
      date: Date.now(),
      pipelineStatus: "Requested",
      intake: {
        completed: Boolean(intake?.symptoms),
        symptoms: intake?.symptoms || "",
        durationOfSymptoms: intake?.durationOfSymptoms || "",
        allergies: intake?.allergies || "",
        medications: intake?.medications || "",
        departmentAnswers: intake?.departmentAnswers || {},
        submittedAt: intake?.symptoms ? Date.now() : 0,
      },
      uploadedReports: Array.isArray(uploadedReports) ? uploadedReports : [],
      visitRecord: {
        vitals: { bp: "", pulse: "", temp: "", spo2: "", weight: "" },
        chiefComplaint: intake?.symptoms || "",
        findings: "",
        diagnosis: "",
        plan: "",
        followUpDays: 0,
        prescriptions: [],
        staffNotes: "",
        updatedAt: Date.now(),
        updatedBy: "Booking Intake",
      },
      telehealth: {
        roomId: mode === "Video" ? `room-${visitId.toLowerCase()}` : "",
        patientWaiting: false,
        admitted: false,
        startedAt: 0,
        endedAt: 0,
        chatMessages: [],
      },
      auditLog: [
        {
          action: "APPOINTMENT_BOOKED",
          actorName: userData.name,
          actorRole: "Patient",
          details: `Booked ${mode} consult (${duration}m) for ${slotDate} ${slotTime}. Total: INR ${pricing.totalAmount}`,
          timestamp: Date.now(),
        },
      ],
    };

    const newAppointment = new appointmentModel(appointmentData);
    await newAppointment.save();

    await doctorModel.findByIdAndUpdate(docId, { slots_booked });
    await slotHoldModel.deleteOne({ docId, slotDate, slotTime });

    res.json({
      success: true,
      message: "Appointment Booked",
      appointmentId: newAppointment._id,
      visitId,
      appointment: sanitizeForPatient(newAppointment),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Upload report (PDF, JPG, PNG) before or after booking
const uploadReportFile = async (req, res) => {
  try {
    const file = req.file;
    const { userId, appointmentId } = req.body;
    if (!file) {
      return res.json({ success: false, message: "No file uploaded" });
    }
    const url = await uploadAsset(file, "pt-clinic/reports");
    const reportEntry = {
      name: file.originalname,
      url,
      mimeType: file.mimetype,
      uploadedAt: Date.now(),
    };

    if (appointmentId) {
      const appt = await appointmentModel.findById(appointmentId);
      if (!appt || appt.userId !== userId) {
        return res.json({ success: false, message: "Unauthorized" });
      }
      appt.uploadedReports.push(reportEntry);
      appt.auditLog.push({
        action: "REPORT_UPLOADED",
        actorName: appt.userData?.name || "Patient",
        actorRole: "Patient",
        details: `Uploaded report: ${file.originalname}`,
        timestamp: Date.now(),
      });
      await appt.save();
    }

    res.json({ success: true, report: reportEntry, message: "Report uploaded" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get user appointments for frontend
const listAppointment = async (req, res) => {
  try {
    const { userId } = req.body;
    const appointments = await appointmentModel.find({ userId });
    res.json({
      success: true,
      appointments: appointments.map(sanitizeForPatient),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Reschedule appointment with server-side limits & history log
const rescheduleAppointment = async (req, res) => {
  try {
    const { userId, appointmentId, newSlotDate, newSlotTime, reason } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }
    if (appt.cancelled || appt.isCompleted) {
      return res.json({
        success: false,
        message: "Completed or cancelled appointments cannot be rescheduled",
      });
    }
    if ((appt.rescheduleCount || 0) >= BOOKING_RULES.MAX_RESCHEDULES) {
      return res.json({
        success: false,
        message: `Reschedule limit reached (max ${BOOKING_RULES.MAX_RESCHEDULES} times)`,
      });
    }

    const oldDt = parseSlotDateTime(appt.slotDate, appt.slotTime);
    if (oldDt) {
      const hoursLeft = (oldDt.getTime() - Date.now()) / 3600000;
      if (hoursLeft < BOOKING_RULES.CANCELLATION_CUTOFF_HOURS && hoursLeft > -24) {
        return res.json({
          success: false,
          message: `Rescheduling closes ${BOOKING_RULES.CANCELLATION_CUTOFF_HOURS} hours before consultation`,
        });
      }
    }

    const doctorData = await doctorModel.findById(appt.docId);
    if (!doctorData) {
      return res.json({ success: false, message: "Doctor not found" });
    }
    const slots_booked = doctorData.slots_booked || {};
    if (slots_booked[newSlotDate]?.includes(newSlotTime)) {
      return res.json({
        success: false,
        message: "Requested new slot is already booked",
      });
    }

    // Release old slot & reserve new slot
    if (slots_booked[appt.slotDate]) {
      slots_booked[appt.slotDate] = slots_booked[appt.slotDate].filter(
        (t) => t !== appt.slotTime
      );
    }
    if (!slots_booked[newSlotDate]) slots_booked[newSlotDate] = [];
    slots_booked[newSlotDate].push(newSlotTime);

    await doctorModel.findByIdAndUpdate(appt.docId, { slots_booked });

    appt.rescheduleHistory.push({
      fromDate: appt.slotDate,
      fromTime: appt.slotTime,
      toDate: newSlotDate,
      toTime: newSlotTime,
      reason: reason || "Patient requested reschedule",
      changedBy: appt.userData?.name || "Patient",
      changedAt: Date.now(),
    });
    appt.rescheduleCount = (appt.rescheduleCount || 0) + 1;
    appt.slotDate = newSlotDate;
    appt.slotTime = newSlotTime;
    appt.auditLog.push({
      action: "APPOINTMENT_RESCHEDULED",
      actorName: appt.userData?.name || "Patient",
      actorRole: "Patient",
      details: `Moved to ${newSlotDate} ${newSlotTime}. Reason: ${reason || "N/A"}`,
      timestamp: Date.now(),
    });
    await appt.save();

    res.json({
      success: true,
      message: "Appointment Rescheduled",
      appointment: sanitizeForPatient(appt),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to cancel appointment
const cancelAppointment = async (req, res) => {
  try {
    const { userId, appointmentId, reason } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (!appointmentData || appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }

    if (appointmentData.cancelled) {
      return res.json({ success: false, message: "Already cancelled" });
    }

    const slotDt = parseSlotDateTime(
      appointmentData.slotDate,
      appointmentData.slotTime
    );
    if (slotDt) {
      const hoursLeft = (slotDt.getTime() - Date.now()) / 3600000;
      if (hoursLeft > 0 && hoursLeft < BOOKING_RULES.CANCELLATION_CUTOFF_HOURS) {
        return res.json({
          success: false,
          message: `Self-cancellation closes ${BOOKING_RULES.CANCELLATION_CUTOFF_HOURS}h prior. Please contact clinic desk.`,
        });
      }
    }

    appointmentData.cancelled = true;
    appointmentData.pipelineStatus = "Cancelled";
    appointmentData.cancellationReason = reason || "Cancelled by patient";
    appointmentData.cancelledBy = "Patient";
    appointmentData.auditLog.push({
      action: "APPOINTMENT_CANCELLED",
      actorName: appointmentData.userData?.name || "Patient",
      actorRole: "Patient",
      details: appointmentData.cancellationReason,
      timestamp: Date.now(),
    });
    await appointmentData.save();

    const { docId, slotDate, slotTime } = appointmentData;
    const doctorData = await doctorModel.findById(docId);
    if (doctorData) {
      let slots_booked = doctorData.slots_booked || {};
      if (slots_booked[slotDate]) {
        slots_booked[slotDate] = slots_booked[slotDate].filter(
          (e) => e !== slotTime
        );
      }
      await doctorModel.findByIdAndUpdate(docId, { slots_booked });
    }

    res.json({ success: true, message: "Appointment Cancelled" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to make payment for appointments using Razorpay (env-driven)
const paymentRazorpay = async (req, res) => {
  try {
    const { appointmentId, userId } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (!appointmentData || appointmentData.cancelled) {
      return res.json({
        success: false,
        message: "Appointment Cancelled or Not Found",
      });
    }
    if (appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized" });
    }

    const razorpayInstance = getRazorpayClient();
    if (!razorpayInstance) {
      return res.json({
        success: false,
        missingKeys: true,
        message:
          "Razorpay API keys are not configured in backend .env (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).",
      });
    }

    const options = {
      amount: Math.round(appointmentData.amount * 100),
      currency: cleanEnvVal(process.env.CURRENCY) || "INR",
      receipt: String(appointmentId),
    };

    const order = await razorpayInstance.orders.create(options);
    res.json({
      success: true,
      order,
      key: cleanEnvVal(process.env.RAZORPAY_KEY_ID),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to verify payment of Razorpay (HMAC-SHA256 signature + order fetch fallback)
const verifyRazorpay = async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    appointmentId,
  } = req.body;
  try {
    const key_secret = cleanEnvVal(process.env.RAZORPAY_KEY_SECRET);
    const razorpayInstance = getRazorpayClient();
    if (!razorpayInstance || !key_secret) {
      return res.json({
        success: false,
        message: "Razorpay keys not configured",
      });
    }

    let isPaid = false;
    let targetId = appointmentId;

    if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const expected = crypto
        .createHmac("sha256", key_secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");
      if (expected === razorpay_signature) {
        isPaid = true;
      }
    }

    if (!isPaid && razorpay_order_id) {
      const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id);
      if (orderInfo?.status === "paid") {
        isPaid = true;
        targetId = orderInfo.receipt || targetId;
      }
    }

    if (isPaid && targetId) {
      const appt = await appointmentModel.findById(targetId);
      if (appt) {
        appt.payment = true;
        if (appt.pipelineStatus === "Requested") {
          appt.pipelineStatus = "Confirmed";
        }
        appt.paymentDetails = {
          status: "Paid",
          method: "Razorpay Online",
          orderId: razorpay_order_id || "",
          paymentId: razorpay_payment_id || "",
          paidAt: Date.now(),
        };
        appt.auditLog.push({
          action: "PAYMENT_RECEIVED",
          actorName: appt.userData?.name || "Patient",
          actorRole: "Patient",
          details: `Paid INR ${appt.amount} via Razorpay (${razorpay_payment_id || razorpay_order_id})`,
          timestamp: Date.now(),
        });
        await appt.save();
      }
      res.json({ success: true, message: "Payment Successful" });
    } else {
      res.json({ success: false, message: "Payment verification failed" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Patient download Prescription PDF (enforces doctor sign-off release gate)
const downloadPrescriptionPdf = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { userId } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.userId !== userId) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    if (!appt.prescriptionSignedOff) {
      return res.status(403).json({
        success: false,
        message: "Prescription unlocks after the consulting doctor signs off.",
      });
    }

    appt.auditLog.push({
      action: "PRESCRIPTION_DOWNLOADED",
      actorName: appt.userData?.name || "Patient",
      actorRole: "Patient",
      details: "Downloaded signed prescription PDF",
      timestamp: Date.now(),
    });
    await appt.save();

    const { buffer, filename } = await generatePrescriptionPDF(appt);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Patient download Invoice PDF
const downloadInvoicePdf = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { userId } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.userId !== userId) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const { buffer, filename } = await generateInvoicePDF(appt);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  requestOtp,
  verifyOtpLogin,
  getProfile,
  updateProfile,
  manageFamilyMember,
  togglePreferredDoctor,
  getSlotQuote,
  holdSlot,
  bookAppointment,
  uploadReportFile,
  listAppointment,
  rescheduleAppointment,
  cancelAppointment,
  paymentRazorpay,
  verifyRazorpay,
  downloadPrescriptionPdf,
  downloadInvoicePdf,
};
