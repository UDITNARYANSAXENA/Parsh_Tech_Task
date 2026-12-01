import React, { useContext, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import { toast } from "react-toastify";
import axios from "axios";
import { assets } from "../../assets/assets_admin/assets";

const DEPARTMENTS = [
  "General Medicine",
  "Dermatology",
  "Dental",
  "Physiotherapy",
  "Paediatrics",
  "Mental Wellness",
];

const AddDoctor = () => {
  const [docImg, setDocImg] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [experience, setExperience] = useState("3 Years");
  const [fees, setFees] = useState("");
  const [about, setAbout] = useState("");
  const [speciality, setSpeciality] = useState("General Medicine");
  const [seniority, setSeniority] = useState("Consultant");
  const [degree, setDegree] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [startHour, setStartHour] = useState(9);
  const [endHour, setEndHour] = useState(20);
  const [slotDuration, setSlotDuration] = useState(30);
  const [busy, setBusy] = useState(false);

  const { backendUrl, aToken } = useContext(AdminContext);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const formData = new FormData();
      if (docImg) formData.append("image", docImg);
      formData.append("name", name);
      formData.append("email", email);
      formData.append("password", password);
      formData.append("experience", experience);
      formData.append("fees", Number(fees));
      formData.append("about", about);
      formData.append("speciality", speciality);
      formData.append("seniority", seniority);
      formData.append("degree", degree);
      formData.append(
        "address",
        JSON.stringify({ line1: address1, line2: address2 })
      );
      formData.append(
        "schedule",
        JSON.stringify({
          startHour: Number(startHour),
          endHour: Number(endHour),
          slotDuration: Number(slotDuration),
          breakStart: "13:00",
          breakEnd: "14:00",
        })
      );

      const { data } = await axios.post(
        backendUrl + "/api/admin/add-doctor",
        formData,
        { headers: { aToken } }
      );

      if (data.success) {
        toast.success(data.message);
        setDocImg(false);
        setName("");
        setEmail("");
        setPassword("");
        setAddress1("");
        setAddress2("");
        setDegree("");
        setAbout("");
        setFees("");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmitHandler} className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Clinician Onboarding
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Add Specialist to PT Clinic
        </h1>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-4">
          <label htmlFor="doc-img" className="cursor-pointer">
            <img
              className="w-20 h-20 rounded-2xl object-cover bg-slate-100 border border-slate-200"
              src={docImg ? URL.createObjectURL(docImg) : assets.upload_area}
              alt="Doctor avatar"
            />
          </label>
          <input
            onChange={(e) => setDocImg(e.target.files[0])}
            type="file"
            id="doc-img"
            accept="image/*"
            hidden
          />
          <div className="text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Upload Physician Photo</p>
            <p>Optional — auto-generates clinic avatar if skipped.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Full Name
            </label>
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              type="text"
              required
              placeholder="Dr. Meera Nair"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Work Email
            </label>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              type="email"
              required
              placeholder="meera@ptclinic.health"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Initial Password
            </label>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              type="password"
              required
              minLength={8}
              placeholder="Min 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Department
            </label>
            <select
              onChange={(e) => setSpeciality(e.target.value)}
              value={speciality}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Seniority Tier
            </label>
            <select
              value={seniority}
              onChange={(e) => setSeniority(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
            >
              <option value="Consultant">Consultant</option>
              <option value="Senior Consultant">Senior Consultant</option>
              <option value="Lead Specialist">Lead Specialist</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Experience
            </label>
            <input
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              required
              placeholder="5 Years"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Qualification / Degree
            </label>
            <input
              onChange={(e) => setDegree(e.target.value)}
              value={degree}
              type="text"
              required
              placeholder="MBBS, MD"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Base Consultation Fee (INR)
            </label>
            <input
              onChange={(e) => setFees(e.target.value)}
              value={fees}
              type="number"
              required
              placeholder="600"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Clinic Wing / Address Line 1
            </label>
            <input
              onChange={(e) => setAddress1(e.target.value)}
              value={address1}
              type="text"
              required
              placeholder="Wing B, Floor 2"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              City / Address Line 2
            </label>
            <input
              onChange={(e) => setAddress2(e.target.value)}
              value={address2}
              type="text"
              required
              placeholder="Sonbhadra, UP"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        {/* Dynamic Scheduling Defaults */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Shift Start Hour (24h)
            </label>
            <input
              type="number"
              min={6}
              max={18}
              value={startHour}
              onChange={(e) => setStartHour(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Shift End Hour (24h)
            </label>
            <input
              type="number"
              min={12}
              max={23}
              value={endHour}
              onChange={(e) => setEndHour(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Slot Interval (mins)
            </label>
            <select
              value={slotDuration}
              onChange={(e) => setSlotDuration(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value={15}>15 mins</option>
              <option value={20}>20 mins</option>
              <option value={30}>30 mins</option>
              <option value={45}>45 mins</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            Clinical Bio
          </label>
          <textarea
            onChange={(e) => setAbout(e.target.value)}
            value={about}
            rows={4}
            required
            placeholder="Specializations, clinical approach..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="px-8 py-3 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold shadow-sm transition"
        >
          {busy ? "Onboarding..." : "Add Specialist"}
        </button>
      </div>
    </form>
  );
};

export default AddDoctor;
