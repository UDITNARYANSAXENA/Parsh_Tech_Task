// PT Clinic Parameter-Driven Service Catalogue, Pricing Engine & Rules Enforcement

export const PT_DEPARTMENTS = [
  {
    id: "General Medicine",
    label: "General Medicine",
    aliases: ["General physician", "General Medicine", "General Physician"],
    description: "Primary consultations, acute illness, preventive checkups & chronic care.",
    defaultDuration: 30,
    durations: [15, 30, 45],
    modes: ["In-Clinic", "Video"],
    followUpWindowDays: 14,
    bundleEligible: false,
    intakePrompts: [
      { key: "feverTemp", label: "Current fever / temperature (if any)" },
      { key: "onset", label: "When did symptoms begin?" },
    ],
    requireReport: false,
  },
  {
    id: "Dermatology",
    label: "Dermatology",
    aliases: ["Dermatologist", "Dermatology"],
    description: "Skin, hair, acne, eczema, rashes and clinical dermatology reviews.",
    defaultDuration: 30,
    durations: [15, 30, 45],
    modes: ["In-Clinic", "Video"],
    followUpWindowDays: 14,
    bundleEligible: false,
    intakePrompts: [
      { key: "affectedArea", label: "Affected skin/hair region" },
      { key: "priorTopicals", label: "Current creams or topical treatments" },
    ],
    requireReport: false,
  },
  {
    id: "Dental",
    label: "Dental",
    aliases: ["Dental", "Dentist"],
    description: "Preventive dental checkups, tooth pain triage, orthodontics & oral hygiene.",
    defaultDuration: 30,
    durations: [30, 45, 60],
    modes: ["In-Clinic", "Video"],
    followUpWindowDays: 14,
    bundleEligible: false,
    intakePrompts: [
      { key: "painScale", label: "Pain level (1-10) & sensitivity" },
      { key: "lastXray", label: "Date of last dental X-ray (if available)" },
    ],
    requireReport: false,
  },
  {
    id: "Physiotherapy",
    label: "Physiotherapy",
    aliases: ["Physiotherapy", "Physiotherapist"],
    description: "Musculoskeletal rehab, sports injury recovery, posture & mobility plans.",
    defaultDuration: 45,
    durations: [30, 45, 60],
    modes: ["In-Clinic", "Video"],
    followUpWindowDays: 21,
    bundleEligible: true,
    bundleSessions: 5,
    bundleDiscountRate: 0.15,
    intakePrompts: [
      { key: "injuryRegion", label: "Joint / muscle area & movement limitation" },
      { key: "painTrigger", label: "What movement worsens or relieves pain?" },
    ],
    requireReport: false,
  },
  {
    id: "Paediatrics",
    label: "Paediatrics",
    aliases: ["Pediatricians", "Paediatrics", "Pediatrics", "Pediatrician"],
    description: "Child wellness, vaccinations, growth milestones & paediatric consultations.",
    defaultDuration: 30,
    durations: [15, 30, 45],
    modes: ["In-Clinic", "Video"],
    followUpWindowDays: 14,
    bundleEligible: false,
    intakePrompts: [
      { key: "childAgeWeight", label: "Child's approximate weight & feeding status" },
      { key: "immunizationUpToDate", label: "Are routine immunizations up to date?" },
    ],
    requireReport: false,
  },
  {
    id: "Mental Wellness",
    label: "Mental Wellness",
    aliases: ["Mental Wellness", "Psychiatrist", "Psychologist", "Neurologist"],
    description: "Confidential therapy, stress & sleep care, anxiety and behavioural wellness.",
    defaultDuration: 45,
    durations: [30, 45, 60],
    modes: ["Video", "In-Clinic"],
    followUpWindowDays: 21,
    bundleEligible: true,
    bundleSessions: 5,
    bundleDiscountRate: 0.15,
    intakePrompts: [
      { key: "sleepQuality", label: "Recent sleep & energy pattern" },
      { key: "sessionFocus", label: "Primary topic you'd like to discuss" },
    ],
    requireReport: false,
  },
];

export const normalizeDepartment = (speciality = "") => {
  const clean = String(speciality).trim().toLowerCase();
  const found = PT_DEPARTMENTS.find(
    (d) =>
      d.id.toLowerCase() === clean ||
      d.aliases.some((a) => a.toLowerCase() === clean)
  );
  return found ? found.id : speciality || "General Medicine";
};

export const getDepartmentMeta = (specialityOrDept = "") => {
  const norm = normalizeDepartment(specialityOrDept);
  return (
    PT_DEPARTMENTS.find((d) => d.id === norm) || PT_DEPARTMENTS[0]
  );
};

export const calculateDynamicPricing = ({
  baseFee = 500,
  seniority = "Consultant",
  mode = "In-Clinic",
  duration = 30,
  isFollowUp = false,
  isBundlePack = false,
  department = "General Medicine",
}) => {
  const deptMeta = getDepartmentMeta(department);
  const numericBase = Number(baseFee) || 500;

  // Seniority factor (kept mild so existing doc.fees remains transparent)
  const seniorityMultiplier =
    seniority === "Lead Specialist"
      ? 1.15
      : seniority === "Senior Consultant"
      ? 1.08
      : 1;

  // Duration multiplier relative to 30m standard
  const dur = Number(duration) || 30;
  const durationMultiplier = dur === 15 ? 0.75 : dur === 45 ? 1.35 : dur === 60 ? 1.65 : 1;

  // Telehealth mode adjustment (10% lower overhead for Video consults)
  const modeAdjustment = mode === "Video" ? -Math.round(numericBase * 0.1) : 0;

  const sessionSubtotal = Math.max(
    100,
    Math.round(numericBase * seniorityMultiplier * durationMultiplier + modeAdjustment)
  );

  let bundleSessions = 1;
  let grossAmount = sessionSubtotal;
  let discountType = "None";
  let discountAmount = 0;

  if (isBundlePack && deptMeta.bundleEligible) {
    bundleSessions = deptMeta.bundleSessions || 5;
    grossAmount = sessionSubtotal * bundleSessions;
    discountType = `${bundleSessions}-Session Care Bundle (15% off)`;
    discountAmount = Math.round(grossAmount * (deptMeta.bundleDiscountRate || 0.15));
  } else if (isFollowUp) {
    discountType = "Follow-Up Window (25% off)";
    discountAmount = Math.round(grossAmount * 0.25);
  }

  const netBeforeTax = Math.max(0, grossAmount - discountAmount);
  const taxRate = 0.05; // 5% healthcare platform & GST inclusive summary
  const taxAmount = Math.round(netBeforeTax * taxRate);
  const totalAmount = netBeforeTax + taxAmount;

  return {
    baseFee: numericBase,
    seniority,
    mode,
    duration: dur,
    modeAdjustment,
    durationMultiplier,
    sessionSubtotal,
    bundleSessions,
    grossAmount,
    discountType,
    discountAmount,
    taxRate,
    taxAmount,
    totalAmount,
  };
};

// Parse slotDate ("DD_M_YYYY") + slotTime ("10:30 AM" or "14:30") into Date object
export const parseSlotDateTime = (slotDate, slotTime) => {
  if (!slotDate || !slotTime) return null;
  const [d, m, y] = slotDate.split("_").map(Number);
  if (!d || !m || !y) return null;
  const timeMatch = String(slotTime)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!timeMatch) return new Date(y, m - 1, d, 12, 0, 0);
  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return new Date(y, m - 1, d, hours, minutes, 0, 0);
};

// Booking rules constants (enforced server-side)
export const BOOKING_RULES = {
  MIN_NOTICE_MINUTES: 30,
  CANCELLATION_CUTOFF_HOURS: 2,
  MAX_RESCHEDULES: 2,
  HOLD_MINUTES: 5,
};

export const generateVisitId = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "PT-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};
