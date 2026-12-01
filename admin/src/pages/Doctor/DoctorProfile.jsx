import React, { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-toastify";

const DoctorProfile = () => {
  const {
    dToken,
    getDocId,
    profileData,
    setProfileData,
    getProfileData,
    backendUrl,
  } = useContext(DoctorContext);
  const { currency } = useContext(AppContext);

  const [isEdit, setIsEdit] = useState(false);
  const [saving, setSaving] = useState(false);

  const updateProfile = async () => {
    setSaving(true);
    try {
      const updateData = {
        docId: getDocId(),
        address: profileData.address,
        fees: Number(profileData.fees),
        available: profileData.available,
        about: profileData.about,
        seniority: profileData.seniority || "Consultant",
        modes: profileData.modes || ["In-Clinic", "Video"],
        schedule: profileData.schedule || {
          startHour: 9,
          endHour: 20,
          slotDuration: 30,
          breakStart: "13:00",
          breakEnd: "14:00",
          leaveDates: [],
        },
      };

      const { data } = await axios.post(
        backendUrl + "/api/doctor/update-profile",
        updateData,
        { headers: { dToken } }
      );
      if (data.success) {
        toast.success(data.message);
        setIsEdit(false);
        getProfileData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (dToken) {
      getProfileData();
    }
  }, [dToken]);

  if (!profileData) return null;

  const schedule = profileData.schedule || {
    startHour: 9,
    endHour: 20,
    slotDuration: 30,
    breakStart: "13:00",
    breakEnd: "14:00",
    leaveDates: [],
  };

  const updateScheduleField = (key, value) => {
    setProfileData((prev) => ({
      ...prev,
      schedule: { ...(prev.schedule || schedule), [key]: value },
    }));
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Dynamic Scheduling & Profile
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Clinician Settings
        </h1>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <img
            className="w-32 h-32 rounded-2xl object-cover object-top bg-slate-100"
            src={profileData.image}
            alt={profileData.name}
          />
          <div className="space-y-1.5 flex-1">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {profileData.name}
            </h2>
            <p className="text-sm text-slate-600">
              {profileData.degree} •{" "}
              {profileData.department || profileData.speciality} •{" "}
              {profileData.experience}
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <span className="px-3 py-1 rounded-full bg-teal-50 text-primary font-semibold">
                {profileData.seniority || "Consultant"}
              </span>
              <span
                className={`px-3 py-1 rounded-full font-semibold ${
                  profileData.available
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {profileData.available ? "Available for Bookings" : "Unavailable"}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-100 pt-5 text-sm">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              About
            </label>
            {isEdit ? (
              <textarea
                rows={3}
                value={profileData.about}
                onChange={(e) =>
                  setProfileData((prev) => ({ ...prev, about: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            ) : (
              <p className="text-slate-600">{profileData.about}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Base Fee ({currency})
              </label>
              {isEdit ? (
                <input
                  type="number"
                  value={profileData.fees}
                  onChange={(e) =>
                    setProfileData((prev) => ({ ...prev, fees: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                />
              ) : (
                <p className="font-bold text-slate-900">
                  {currency}
                  {profileData.fees}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Address Line 1
              </label>
              {isEdit ? (
                <input
                  type="text"
                  value={profileData.address?.line1 || ""}
                  onChange={(e) =>
                    setProfileData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line1: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                />
              ) : (
                <p className="text-slate-700">
                  {profileData.address?.line1 || "-"}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Address Line 2
              </label>
              {isEdit ? (
                <input
                  type="text"
                  value={profileData.address?.line2 || ""}
                  onChange={(e) =>
                    setProfileData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line2: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                />
              ) : (
                <p className="text-slate-700">
                  {profileData.address?.line2 || "-"}
                </p>
              )}
            </div>
          </div>

          {/* Dynamic Scheduling Panel */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Dynamic Schedule Configuration
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Start Hour
                </label>
                <input
                  type="number"
                  disabled={!isEdit}
                  value={schedule.startHour ?? 9}
                  onChange={(e) =>
                    updateScheduleField("startHour", Number(e.target.value))
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  End Hour
                </label>
                <input
                  type="number"
                  disabled={!isEdit}
                  value={schedule.endHour ?? 20}
                  onChange={(e) =>
                    updateScheduleField("endHour", Number(e.target.value))
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Slot (mins)
                </label>
                <select
                  disabled={!isEdit}
                  value={schedule.slotDuration ?? 30}
                  onChange={(e) =>
                    updateScheduleField("slotDuration", Number(e.target.value))
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                >
                  <option value={15}>15</option>
                  <option value={20}>20</option>
                  <option value={30}>30</option>
                  <option value={45}>45</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Break Start
                </label>
                <input
                  type="time"
                  disabled={!isEdit}
                  value={schedule.breakStart || "13:00"}
                  onChange={(e) =>
                    updateScheduleField("breakStart", e.target.value)
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Break End
                </label>
                <input
                  type="time"
                  disabled={!isEdit}
                  value={schedule.breakEnd || "14:00"}
                  onChange={(e) =>
                    updateScheduleField("breakEnd", e.target.value)
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              disabled={!isEdit}
              checked={Boolean(profileData.available)}
              onChange={() =>
                isEdit &&
                setProfileData((prev) => ({
                  ...prev,
                  available: !prev.available,
                }))
              }
              className="accent-primary w-4 h-4"
            />
            Available for Online & Clinic Appointments
          </label>
        </div>

        <div className="pt-2">
          {isEdit ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={updateProfile}
                className="px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-dark"
              >
                {saving ? "Saving..." : "Save Profile & Schedule"}
              </button>
              <button
                type="button"
                onClick={() => setIsEdit(false)}
                className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEdit(true)}
              className="px-6 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Edit Profile & Schedule
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
