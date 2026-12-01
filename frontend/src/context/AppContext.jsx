import { createContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { ENV } from "../config/env";

export const AppContext = createContext();

export const PT_DEPARTMENTS = [
  {
    id: "General Medicine",
    label: "General Medicine",
    aliases: ["General physician", "General Medicine", "General Physician"],
    tagline: "Primary care, fever & chronic checkups",
    defaultDuration: 30,
    durations: [15, 30, 45],
    bundleEligible: false,
    accent: "bg-teal-50 text-teal-700 border-teal-200",
    intakePrompts: [
      { key: "feverTemp", label: "Current temperature / fever (if any)" },
      { key: "onset", label: "When did symptoms start?" },
    ],
  },
  {
    id: "Dermatology",
    label: "Dermatology",
    aliases: ["Dermatologist", "Dermatology"],
    tagline: "Skin, hair, acne & allergy reviews",
    defaultDuration: 30,
    durations: [15, 30, 45],
    bundleEligible: false,
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    intakePrompts: [
      { key: "affectedArea", label: "Affected skin or hair area" },
      { key: "priorTopicals", label: "Creams or topicals already tried" },
    ],
  },
  {
    id: "Dental",
    label: "Dental",
    aliases: ["Dental", "Dentist"],
    tagline: "Oral exams, pain triage & preventive care",
    defaultDuration: 30,
    durations: [30, 45, 60],
    bundleEligible: false,
    accent: "bg-sky-50 text-sky-700 border-sky-200",
    intakePrompts: [
      { key: "painScale", label: "Pain level (1-10) & sensitivity" },
      { key: "lastXray", label: "Date of last dental X-ray (optional)" },
    ],
  },
  {
    id: "Physiotherapy",
    label: "Physiotherapy",
    aliases: ["Physiotherapy", "Physiotherapist"],
    tagline: "Sports rehab, posture & 5-session packs",
    defaultDuration: 45,
    durations: [30, 45, 60],
    bundleEligible: true,
    accent: "bg-amber-50 text-amber-800 border-amber-200",
    intakePrompts: [
      { key: "injuryRegion", label: "Joint / muscle region & limitation" },
      { key: "painTrigger", label: "Movements that trigger discomfort" },
    ],
  },
  {
    id: "Paediatrics",
    label: "Paediatrics",
    aliases: ["Pediatricians", "Paediatrics", "Pediatrics", "Pediatrician"],
    tagline: "Child wellness, growth & vaccinations",
    defaultDuration: 30,
    durations: [15, 30, 45],
    bundleEligible: false,
    accent: "bg-cyan-50 text-cyan-800 border-cyan-200",
    intakePrompts: [
      { key: "childAgeWeight", label: "Child's approximate weight" },
      { key: "immunizationUpToDate", label: "Are immunizations up to date?" },
    ],
  },
  {
    id: "Mental Wellness",
    label: "Mental Wellness",
    aliases: ["Mental Wellness", "Psychiatrist", "Psychologist", "Neurologist"],
    tagline: "Confidential therapy, sleep & stress care",
    defaultDuration: 45,
    durations: [30, 45, 60],
    bundleEligible: true,
    accent: "bg-slate-100 text-slate-800 border-slate-300",
    intakePrompts: [
      { key: "sleepQuality", label: "Recent sleep & energy pattern" },
      { key: "sessionFocus", label: "Primary topic you want to discuss" },
    ],
  },
];

export const normalizeDepartment = (speciality = "") => {
  const clean = String(speciality).trim().toLowerCase();
  const match = PT_DEPARTMENTS.find(
    (d) =>
      d.id.toLowerCase() === clean ||
      d.aliases.some((a) => a.toLowerCase() === clean)
  );
  return match ? match.id : speciality || "General Medicine";
};

export const getDepartmentMeta = (speciality = "") => {
  const norm = normalizeDepartment(speciality);
  return PT_DEPARTMENTS.find((d) => d.id === norm) || PT_DEPARTMENTS[0];
};

const AppContextProvider = (props) => {
  const currencySymbol = ENV.CURRENCY_SYMBOL;
  const backendUrl = ENV.BACKEND_URL;

  const [doctors, setDoctors] = useState([]);
  const [token, setToken] = useState(
    localStorage.getItem("token") ? localStorage.getItem("token") : false
  );
  const [userData, setUserData] = useState(false);

  const getDoctorsData = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/doctor/list");
      if (data.success) {
        setDoctors(data.doctors);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    }
  };

  const loadUserProfileData = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/user/get-profile", {
        headers: { token },
      });
      if (data.success) {
        setUserData(data.userData);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    }
  };

  const togglePreferredDoctor = async (docId) => {
    if (!token) {
      toast.info("Sign in to save preferred doctors");
      return;
    }
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/preferred-doctor",
        { docId },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        setUserData((prev) =>
          prev ? { ...prev, preferredDoctors: data.preferredDoctors } : prev
        );
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const value = {
    doctors,
    getDoctorsData,
    currencySymbol,
    token,
    setToken,
    backendUrl,
    userData,
    setUserData,
    loadUserProfileData,
    togglePreferredDoctor,
    departments: PT_DEPARTMENTS,
    normalizeDepartment,
    getDepartmentMeta,
  };

  useEffect(() => {
    getDoctorsData();
  }, []);

  useEffect(() => {
    if (token) {
      loadUserProfileData();
    } else {
      setUserData(false);
    }
  }, [token]);

  return (
    <AppContext.Provider value={value}>{props.children}</AppContext.Provider>
  );
};

export default AppContextProvider;
