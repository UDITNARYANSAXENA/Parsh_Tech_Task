import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
  {
    startHour: { type: Number, default: 9 },
    endHour: { type: Number, default: 20 },
    slotDuration: { type: Number, default: 30 },
    bufferMinutes: { type: Number, default: 0 },
    breakStart: { type: String, default: "13:00" },
    breakEnd: { type: String, default: "14:00" },
    leaveDates: { type: [String], default: [] },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    image: { type: String, required: true },
    speciality: { type: String, required: true },
    department: { type: String, default: "" },
    seniority: {
      type: String,
      enum: ["Consultant", "Senior Consultant", "Lead Specialist"],
      default: "Consultant",
    },
    degree: { type: String, required: true },
    experience: { type: String, required: true },
    about: { type: String, required: true },
    available: { type: Boolean, default: true },
    fees: { type: Number, required: true },
    modes: { type: [String], default: ["In-Clinic", "Video"] },
    followUpWindowDays: { type: Number, default: 14 },
    schedule: { type: scheduleSchema, default: () => ({}) },
    address: { type: Object, required: true },
    date: { type: Number, required: true },
    slots_booked: { type: Object, default: {} },
  },
  { minimize: false }
);

const doctorModel =
  mongoose.models.doctor || mongoose.model("doctor", doctorSchema);

export default doctorModel;
