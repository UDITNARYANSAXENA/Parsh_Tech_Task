import { createContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ENV } from "../config/env";

export const DoctorContext = createContext();

const DoctorContextProvider = (props) => {
  const [dToken, setDToken] = useState(
    localStorage.getItem("dToken") ? localStorage.getItem("dToken") : ""
  );
  const [appointments, setAppointments] = useState([]);
  const [dashData, setDashData] = useState(false);
  const [profileData, setProfileData] = useState(false);

  const backendUrl = ENV.BACKEND_URL;
  const getDocId = () => localStorage.getItem("dId");

  const getAppointments = async () => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/appointments",
        { docId: getDocId() },
        { headers: { dToken } }
      );
      if (data.success) {
        setAppointments(data.appointments.slice().reverse());
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const completeAppointment = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/complete-appointment",
        { docId: getDocId(), appointmentId },
        { headers: { dToken } }
      );
      if (data.success) {
        toast.success(data.message);
        getAppointments();
        getDashData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/cancel-appointment",
        { docId: getDocId(), appointmentId },
        { headers: { dToken } }
      );
      if (data.success) {
        toast.success(data.message);
        getAppointments();
        getDashData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const advancePipeline = async (appointmentId, stage) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/advance-pipeline",
        { docId: getDocId(), appointmentId, stage },
        { headers: { dToken } }
      );
      if (data.success) {
        toast.success(data.message);
        getAppointments();
        getDashData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updatePaymentStatus = async (
    appointmentId,
    paid,
    method = "Cash at Clinic"
  ) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/update-payment",
        { docId: getDocId(), appointmentId, paid, method },
        { headers: { dToken } }
      );
      if (data.success) {
        toast.success(data.message);
        getAppointments();
        getDashData();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const getDashData = async () => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/dashboard",
        { docId: getDocId() },
        { headers: { dToken } }
      );
      if (data.success) {
        setDashData(data.dashData);
      } else {
        if (String(data.message).toLowerCase().includes("not authorized")) {
          localStorage.removeItem("dToken");
          setDToken("");
        }
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const getProfileData = async () => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/profile",
        { docId: getDocId() },
        { headers: { dToken } }
      );
      if (data.success) {
        setProfileData(data.profileData);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const value = {
    dToken,
    setDToken,
    backendUrl,
    getDocId,
    appointments,
    setAppointments,
    getAppointments,
    completeAppointment,
    cancelAppointment,
    advancePipeline,
    updatePaymentStatus,
    dashData,
    setDashData,
    getDashData,
    profileData,
    setProfileData,
    getProfileData,
  };

  return (
    <DoctorContext.Provider value={value}>
      {props.children}
    </DoctorContext.Provider>
  );
};

export default DoctorContextProvider;
