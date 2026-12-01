import React, { useContext, useEffect, useState } from "react";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";

const RelatedDoctor = ({ speciality, docId }) => {
  const { doctors, currencySymbol, normalizeDepartment } = useContext(AppContext);
  const navigate = useNavigate();
  const [relDoc, setRelDoc] = useState([]);

  useEffect(() => {
    if (doctors.length > 0 && speciality) {
      const targetDept = normalizeDepartment(speciality);
      const doctorsData = doctors.filter(
        (doc) =>
          (normalizeDepartment(doc.speciality) === targetDept ||
            doc.speciality === speciality) &&
          doc._id !== docId
      );
      setRelDoc(doctorsData);
    }
  }, [doctors, speciality, docId]);

  if (relDoc.length === 0) return null;

  return (
    <section className="mt-14 pt-10 border-t border-slate-200">
      <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
        Other Specialists in {normalizeDepartment(speciality)}
      </h2>
      <p className="text-sm text-slate-500 mb-6">
        Compare availability and fees across colleagues in this department.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {relDoc.slice(0, 4).map((item) => (
          <div
            key={item._id}
            onClick={() => {
              navigate(`/appointment/${item._id}`);
              window.scrollTo(0, 0);
            }}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden cursor-pointer hover:shadow-md hover:border-primary/40 transition"
          >
            <img
              className="w-full h-44 object-cover object-top bg-slate-100"
              src={item.image}
              alt={item.name}
            />
            <div className="p-4">
              <p className="text-xs font-semibold text-primary">
                {item.department || normalizeDepartment(item.speciality)}
              </p>
              <p className="font-display font-bold text-slate-900 mt-0.5">
                {item.name}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {currencySymbol}
                {item.fees} • {item.experience}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default RelatedDoctor;
