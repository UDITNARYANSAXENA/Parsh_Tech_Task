import React, { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  HeartIcon,
  PlusIcon,
  UploadIcon,
  UsersIcon,
  XIcon,
} from "../components/Icons";

const MyProfile = () => {
  const {
    userData,
    setUserData,
    token,
    backendUrl,
    loadUserProfileData,
    doctors,
    togglePreferredDoctor,
  } = useContext(AppContext);
  const navigate = useNavigate();

  const [isEdit, setIsEdit] = useState(false);
  const [image, setImage] = useState(false);

  const [memberName, setMemberName] = useState("");
  const [memberRelation, setMemberRelation] = useState("Child");
  const [memberDob, setMemberDob] = useState("");
  const [memberGender, setMemberGender] = useState("Male");
  const [memberBlood, setMemberBlood] = useState("");

  const updateUserProfileData = async () => {
    try {
      const formData = new FormData();
      formData.append("name", userData.name);
      formData.append("phone", userData.phone);
      formData.append("address", JSON.stringify(userData.address));
      formData.append("gender", userData.gender);
      formData.append("dob", userData.dob);
      image && formData.append("image", image);

      const { data } = await axios.post(
        backendUrl + "/api/user/update-profile",
        formData,
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        await loadUserProfileData();
        setIsEdit(false);
        setImage(false);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const addFamilyMember = async (e) => {
    e.preventDefault();
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/family-members",
        {
          action: "add",
          member: {
            name: memberName,
            relation: memberRelation,
            dob: memberDob,
            gender: memberGender,
            bloodGroup: memberBlood,
          },
        },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        setMemberName("");
        setMemberDob("");
        setMemberBlood("");
        loadUserProfileData();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeFamilyMember = async (memberId) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/family-members",
        { action: "remove", memberId },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message);
        loadUserProfileData();
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (!userData) return null;

  const preferredDoctors = doctors.filter((d) =>
    (userData.preferredDoctors || []).includes(d._id)
  );

  return (
    <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Primary Profile Card */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-4">
          {isEdit ? (
            <label className="relative cursor-pointer group">
              <img
                className="w-24 h-24 rounded-2xl object-cover bg-slate-100"
                src={image ? URL.createObjectURL(image) : userData.image}
                alt={userData.name}
              />
              <span className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition">
                <UploadIcon className="w-5 h-5" />
              </span>
              <input
                onChange={(e) => setImage(e.target.files[0])}
                type="file"
                accept="image/*"
                className="sr-only"
              />
            </label>
          ) : (
            <img
              className="w-24 h-24 rounded-2xl object-cover bg-slate-100"
              src={userData.image}
              alt={userData.name}
            />
          )}

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Account Status: {userData.isVerified ? "Verified" : "Active"}
            </p>
            {isEdit ? (
              <input
                className="mt-1 px-3 py-1.5 rounded-xl border border-slate-300 font-display text-xl font-bold"
                type="text"
                value={userData.name}
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            ) : (
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {userData.name}
              </h1>
            )}
            <p className="text-xs text-slate-500 mt-0.5">{userData.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-slate-100 pt-5">
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Phone
            </label>
            {isEdit ? (
              <input
                type="tel"
                value={userData.phone}
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            ) : (
              <p className="font-medium text-slate-800">{userData.phone}</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Gender
            </label>
            {isEdit ? (
              <select
                value={userData.gender}
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, gender: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            ) : (
              <p className="font-medium text-slate-800">{userData.gender}</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Date of Birth
            </label>
            {isEdit ? (
              <input
                type="date"
                value={userData.dob}
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, dob: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            ) : (
              <p className="font-medium text-slate-800">{userData.dob}</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Address
            </label>
            {isEdit ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={userData.address?.line1 || ""}
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line1: e.target.value },
                    }))
                  }
                  placeholder="Line 1"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  value={userData.address?.line2 || ""}
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line2: e.target.value },
                    }))
                  }
                  placeholder="Line 2"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            ) : (
              <p className="font-medium text-slate-800">
                {userData.address?.line1 || "-"} {userData.address?.line2}
              </p>
            )}
          </div>
        </div>

        <div className="pt-2">
          {isEdit ? (
            <button
              type="button"
              onClick={updateUserProfileData}
              className="px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-dark transition"
            >
              Save Changes
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEdit(true)}
              className="px-6 py-2.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary transition"
            >
              Edit Profile
            </button>
          )}
        </div>
      </section>

      {/* Family Profiles & Preferred Doctors */}
      <div className="lg:col-span-6 space-y-6">
        <section className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <UsersIcon className="w-5 h-5 text-primary" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Saved Family Members
            </h2>
          </div>

          <div className="space-y-2">
            {(userData.familyMembers || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                Add a dependent to book consultations on their behalf in one click.
              </p>
            ) : (
              userData.familyMembers.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {m.name}{" "}
                      <span className="font-normal text-primary">
                        ({m.relation})
                      </span>
                    </p>
                    <p className="text-slate-500">
                      {m.gender} • DOB: {m.dob || "-"} • Blood:{" "}
                      {m.bloodGroup || "-"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => removeFamilyMember(m._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={addFamilyMember}
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100"
          >
            <input
              type="text"
              required
              placeholder="Member name"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <select
              value={memberRelation}
              onChange={(e) => setMemberRelation(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            >
              <option value="Child">Child</option>
              <option value="Spouse">Spouse</option>
              <option value="Parent">Parent</option>
              <option value="Sibling">Sibling</option>
            </select>
            <input
              type="date"
              value={memberDob}
              onChange={(e) => setMemberDob(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <select
              value={memberGender}
              onChange={(e) => setMemberGender(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <input
              type="text"
              placeholder="Blood (e.g. O+)"
              value={memberBlood}
              onChange={(e) => setMemberBlood(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <PlusIcon className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        </section>

        {/* Preferred Doctors */}
        <section className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <HeartIcon className="w-5 h-5 text-rose-500" filled />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Preferred Doctors
            </h2>
          </div>

          {preferredDoctors.length === 0 ? (
            <p className="text-xs text-slate-500">
              Tap the heart icon on any specialist to save them here for quick rebooking.
            </p>
          ) : (
            <div className="space-y-2.5">
              {preferredDoctors.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={doc.image}
                      alt={doc.name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div>
                      <p className="font-bold text-slate-900">{doc.name}</p>
                      <p className="text-slate-500">{doc.speciality}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/appointment/${doc._id}`)}
                      className="px-3 py-1.5 rounded-full bg-primary text-white font-semibold"
                    >
                      Book
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePreferredDoctor(doc._id)}
                      className="p-1.5 text-rose-500"
                      aria-label="Remove preferred doctor"
                    >
                      <XIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MyProfile;
