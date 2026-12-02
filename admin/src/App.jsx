import React, { useContext, useEffect } from "react";
import Login from "./pages/Login";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AdminContext } from "./context/AdminContext";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Admin/Dashboard";
import AllAppointments from "./pages/Admin/AllAppointments";
import AddDoctor from "./pages/Admin/AddDoctor";
import DoctorsList from "./pages/Admin/DoctorsList";
import DoctorAppointments from "./pages/Doctor/DoctorAppointments";
import { DoctorContext } from "./context/DoctorContext";
import DoctorDashboard from "./pages/Doctor/DoctorDashboard";
import DoctorProfile from "./pages/Doctor/DoctorProfile";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: "" };
  }
  static getDerivedStateFromError(err) {
    return { hasError: true, error: err?.message || "Unexpected UI error" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9F8] p-6">
          <div className="max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-md space-y-3 text-center">
            <h1 className="font-display text-lg font-bold text-slate-900">
              Something went wrong in the console
            </h1>
            <p className="text-xs text-rose-600">{this.state.error}</p>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("aToken");
                localStorage.removeItem("dToken");
                window.location.href = "/";
              }}
              className="px-5 py-2 rounded-full bg-primary text-white text-xs font-semibold"
            >
              Reset Session & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
};

const App = () => {
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  return (
    <ErrorBoundary>
      <ScrollToTop />
      {aToken || dToken ? (
        <div className="min-h-screen bg-[#F7F9F8] text-[#0F172A]">
          <ToastContainer position="top-right" autoClose={3000} />
          <Navbar />
          <div className="flex items-start">
            <Sidebar />
            <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
              <Routes>
                <Route
                  path="/"
                  element={
                    <Navigate
                      to={aToken ? "/admin-dashboard" : "/doctor-dashboard"}
                      replace
                    />
                  }
                />
                <Route path="/admin-dashboard" element={<Dashboard />} />
                <Route path="/all-appointments" element={<AllAppointments />} />
                <Route path="/add-doctor" element={<AddDoctor />} />
                <Route path="/doctor-list" element={<DoctorsList />} />

                <Route
                  path="/doctor-appointments"
                  element={<DoctorAppointments />}
                />
                <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
                <Route path="/doctor-profile" element={<DoctorProfile />} />
              </Routes>
            </main>
          </div>
        </div>
      ) : (
        <>
          <Login />
          <ToastContainer position="top-right" autoClose={3000} />
        </>
      )}
    </ErrorBoundary>
  );
};

export default App;
