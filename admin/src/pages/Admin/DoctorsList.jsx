import React, { useContext, useEffect } from "react";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";

const DoctorsList = () => {
  const { aToken, doctors, getAllDoctors, changeAvailability } =
    useContext(AdminContext);
  const { currency } = useContext(AppContext);

  useEffect(() => {
    if (aToken) {
      getAllDoctors();
    }
  }, [aToken]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Clinician Roster
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          All Specialists ({doctors.length})
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {doctors.map((item) => (
          <div
            key={item._id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
          >
            <img
              className="w-full h-48 object-cover object-top bg-slate-100"
              src={item.image}
              alt={item.name}
            />
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-primary">
                    {item.department || item.speciality}
                  </span>
                  <span className="text-slate-500">
                    {item.seniority || "Consultant"}
                  </span>
                </div>
                <p className="font-display font-bold text-base text-slate-900 mt-1">
                  {item.name}
                </p>
                <p className="text-xs text-slate-500">
                  {item.degree} • {currency}
                  {item.fees}
                </p>
              </div>

              <label className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                <span>Accepting Bookings</span>
                <input
                  onChange={() => changeAvailability(item._id)}
                  type="checkbox"
                  checked={item.available}
                  className="accent-primary w-4 h-4"
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DoctorsList;
