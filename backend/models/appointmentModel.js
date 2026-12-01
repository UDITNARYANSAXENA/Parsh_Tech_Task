import mongoose from "mongoose";

const prescriptionItemSchema = new mongoose.Schema(
  {
    medicine: { type: String, required: true },
    dosage: { type: String, default: "" },
    frequency: { type: String, default: "" },
    duration: { type: String, default: "" },
    instructions: { type: String, default: "" },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema({
  visitId: { type: String, default: "" },
  userId: { type: String, required: true },
  docId: { type: String, required: true },
  slotDate: { type: String, required: true },
  slotTime: { type: String, required: true },
  userData: { type: Object, required: true },
  docData: { type: Object, required: true },
  department: { type: String, default: "General Medicine" },
  mode: {
    type: String,
    enum: ["In-Clinic", "Video"],
    default: "In-Clinic",
  },
  duration: { type: Number, default: 30 },
  patientFor: {
    type: Object,
    default: { isDependent: false, name: "", relation: "Self" },
  },
  amount: { type: Number, required: true },
  pricing: {
    type: Object,
    default: {
      baseFee: 0,
      modeAdjustment: 0,
      durationMultiplier: 1,
      discountType: "None",
      discountAmount: 0,
      taxRate: 0.05,
      taxAmount: 0,
      totalAmount: 0,
      bundleSessions: 1,
    },
  },
  date: { type: Number, required: true },
  cancelled: { type: Boolean, default: false },
  payment: { type: Boolean, default: false },
  isCompleted: { type: Boolean, default: false },
  pipelineStatus: {
    type: String,
    enum: [
      "Requested",
      "Confirmed",
      "Checked-in",
      "In consult",
      "Completed",
      "Follow-up",
      "Cancelled",
      "No-show",
    ],
    default: "Requested",
  },
  paymentDetails: {
    type: Object,
    default: {
      status: "Pending",
      method: "",
      orderId: "",
      paymentId: "",
      paidAt: 0,
    },
  },
  intake: {
    type: Object,
    default: {
      completed: false,
      symptoms: "",
      durationOfSymptoms: "",
      allergies: "",
      medications: "",
      departmentAnswers: {},
      submittedAt: 0,
    },
  },
  uploadedReports: {
    type: [
      {
        name: String,
        url: String,
        mimeType: String,
        uploadedAt: Number,
      },
    ],
    default: [],
  },
  visitRecord: {
    type: Object,
    default: {
      vitals: { bp: "", pulse: "", temp: "", spo2: "", weight: "" },
      chiefComplaint: "",
      findings: "",
      diagnosis: "",
      plan: "",
      followUpDays: 0,
      prescriptions: [],
      staffNotes: "",
      updatedAt: 0,
      updatedBy: "",
    },
  },
  noteVersions: {
    type: [
      {
        version: Number,
        savedAt: Number,
        savedBy: String,
        role: String,
        snapshot: Object,
      },
    ],
    default: [],
  },
  prescriptionSignedOff: { type: Boolean, default: false },
  signedOffAt: { type: Number, default: 0 },
  signedOffBy: { type: String, default: "" },
  rescheduleCount: { type: Number, default: 0 },
  rescheduleHistory: {
    type: [
      {
        fromDate: String,
        fromTime: String,
        toDate: String,
        toTime: String,
        reason: String,
        changedBy: String,
        changedAt: Number,
      },
    ],
    default: [],
  },
  cancellationReason: { type: String, default: "" },
  cancelledBy: { type: String, default: "" },
  auditLog: {
    type: [
      {
        action: String,
        actorName: String,
        actorRole: String,
        details: String,
        timestamp: Number,
      },
    ],
    default: [],
  },
  telehealth: {
    type: Object,
    default: {
      roomId: "",
      patientWaiting: false,
      admitted: false,
      startedAt: 0,
      endedAt: 0,
      chatMessages: [],
    },
  },
  reminderSent: { type: Boolean, default: false },
});

// Keep schema compatible while allowing structured prescription array edits
export { prescriptionItemSchema };

const appointmentModel =
  mongoose.models.appointment ||
  mongoose.model("appointment", appointmentSchema);

export default appointmentModel;
