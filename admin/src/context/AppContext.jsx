import { createContext } from "react";
import { ENV } from "../config/env";

export const AppContext = createContext();

const AppContextProvider = (props) => {
  const currency = ENV.CURRENCY_SYMBOL;

  const calculateAge = (dob) => {
    if (!dob || dob === "Not Selected") return "-";
    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) return "-";
    return new Date().getFullYear() - birthDate.getFullYear();
  };

  const months = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const slotDateFormat = (slotDate) => {
    if (!slotDate || typeof slotDate !== "string") return "-";
    if (!slotDate.includes("_")) return slotDate;
    const dateArray = slotDate.split("_");
    return `${dateArray[0]} ${months[Number(dateArray[1])] || dateArray[1]} ${
      dateArray[2] || ""
    }`;
  };

  const value = {
    calculateAge,
    slotDateFormat,
    currency,
  };

  return (
    <AppContext.Provider value={value}>{props.children}</AppContext.Provider>
  );
};

export default AppContextProvider;
