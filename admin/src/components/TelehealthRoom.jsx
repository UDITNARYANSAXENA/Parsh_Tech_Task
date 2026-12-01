import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { toast } from "react-toastify";
import { ENV } from "../config/env";
import {
  CheckCircleIcon,
  PhoneOffIcon,
  RefreshIcon,
  SendIcon,
  ShieldCheckIcon,
  VideoIcon,
  XIcon,
} from "./Icons";

const TelehealthRoom = ({
  open,
  onClose,
  appointment,
  backendUrl,
  doctorName = "Doctor",
}) => {
  const dialogRef = useRef(null);
  const socketRef = useRef(null);

  const [admitted, setAdmitted] = useState(
    Boolean(appointment?.telehealth?.admitted)
  );
  const [provider, setProvider] = useState(ENV.VIDEO_PROVIDER); // 'mirotalk' | 'vdoninja'
  const [peers, setPeers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [roomKey, setRoomKey] = useState(0);

  const rawRoom =
    appointment?.telehealth?.roomId ||
    `ptclinic-${appointment?.visitId || appointment?._id || "consult"}`;
  const cleanRoom = `PTClinic_${String(rawRoom).replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const mirotalkUrl = `${ENV.MIROTALK_URL}?room=${encodeURIComponent(
    cleanRoom
  )}&name=${encodeURIComponent(
    doctorName || "Doctor"
  )}&audio=1&video=1&chat=0&notify=0&noiseSuppression=1`;

  const vdoNinjaBase = ENV.VDONINJA_URL.includes("?")
    ? `${ENV.VDONINJA_URL}&`
    : `${ENV.VDONINJA_URL}?`;
  const vdoNinjaUrl = `${vdoNinjaBase}room=${encodeURIComponent(
    cleanRoom
  )}&label=${encodeURIComponent(doctorName || "Doctor")}&autostart`;

  const activeUrl = provider === "vdoninja" ? vdoNinjaUrl : mirotalkUrl;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const cleanupSocket = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  useEffect(() => {
    if (!open || !appointment?._id) return;
    let active = true;
    setAdmitted(Boolean(appointment?.telehealth?.admitted));

    const start = async () => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/telehealth/room/${appointment._id}`
        );
        if (active && data.success) {
          setMessages(data.room.chatMessages || []);
          setAdmitted(Boolean(data.room.admitted));
        }
      } catch {
        // ignore
      }

      if (!active) return;
      const socket = io(backendUrl, { transports: ["websocket", "polling"] });
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("join-room", {
          roomId: rawRoom,
          appointmentId: appointment._id,
          role: "doctor",
          name: doctorName,
        });
      });

      socket.on("room-peers", (peerList) => setPeers(peerList || []));
      socket.on("peer-joined", ({ role: peerRole }) => {
        if (peerRole === "patient") {
          toast.info("Patient joined the waiting room");
        }
      });
      socket.on("chat-message", (msg) => {
        setMessages((prev) => [...prev, msg]);
      });
    };

    start();

    return () => {
      active = false;
      cleanupSocket();
    };
  }, [open, appointment?._id]);

  const handleAdmitPatient = async () => {
    setAdmitted(true);
    socketRef.current?.emit("admit-patient", {
      roomId: rawRoom,
      appointmentId: appointment._id,
    });
    try {
      await axios.post(backendUrl + "/api/doctor/admit-telehealth", {
        docId: appointment.docId,
        appointmentId: appointment._id,
      });
      toast.success("Patient admitted into video consult");
    } catch {
      // socket already admitted
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !socketRef.current) return;
    socketRef.current.emit("chat-message", {
      roomId: rawRoom,
      appointmentId: appointment._id,
      senderName: doctorName,
      senderRole: "doctor",
      message: chatInput,
    });
    setChatInput("");
  };

  if (!open) return null;

  const patientWaiting = peers.some((p) => p.role === "patient");

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="doc-telehealth-title"
      onCancel={(e) => {
        e.preventDefault();
        cleanupSocket();
        onClose?.();
      }}
      className="max-w-6xl w-[96vw] rounded-2xl bg-slate-950 text-white shadow-2xl overflow-hidden"
    >
      <div className="flex flex-col h-[88vh] max-h-[800px]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-teal-500/15 text-teal-400">
              <VideoIcon className="w-5 h-5" />
            </span>
            <div>
              <h1 id="doc-telehealth-title" className="text-sm sm:text-base font-semibold">
                Clinician Video Consult • {appointment?.visitId}
              </h1>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheckIcon className="w-3.5 h-3.5" /> Free WebRTC Room
                </span>
                <span>•</span>
                <span>Patient: {appointment?.userData?.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-full bg-slate-800 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setProvider("mirotalk")}
                className={`px-2.5 py-1 rounded-full transition ${
                  provider === "mirotalk" ? "bg-primary text-white" : "text-slate-300"
                }`}
              >
                MiroTalk
              </button>
              <button
                type="button"
                onClick={() => setProvider("vdoninja")}
                className={`px-2.5 py-1 rounded-full transition ${
                  provider === "vdoninja" ? "bg-primary text-white" : "text-slate-300"
                }`}
              >
                VDO.Ninja
              </button>
            </div>

            {!admitted ? (
              <button
                type="button"
                onClick={handleAdmitPatient}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
              >
                <CheckCircleIcon className="w-4 h-4" />
                {patientWaiting ? "Admit Waiting Patient" : "Admit & Open Room"}
              </button>
            ) : (
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
                Patient Admitted
              </span>
            )}

            <button
              type="button"
              onClick={() => setRoomKey((k) => k + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs text-teal-300"
            >
              <RefreshIcon className="w-3.5 h-3.5" /> Reconnect
            </button>
            <a
              href={activeUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              Open in Tab ↗
            </a>
            <button
              type="button"
              onClick={() => {
                cleanupSocket();
                onClose?.();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white"
            >
              <PhoneOffIcon className="w-3.5 h-3.5" /> End Call
            </button>
            <button
              type="button"
              onClick={() => {
                cleanupSocket();
                onClose?.();
              }}
              aria-label="Close video room"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] min-h-0">
          <div className="relative bg-slate-950 flex flex-col p-3 min-h-[340px]">
            <iframe
              key={`${provider}-${roomKey}`}
              title="PT Clinic Clinician Video Room"
              src={activeUrl}
              allow="camera; microphone; speaker-selection; display-capture; fullscreen; clipboard-read; clipboard-write; web-share; autoplay; picture-in-picture; screen-wake-lock"
              className="w-full h-full rounded-2xl border border-slate-800 bg-slate-900"
            />
          </div>

          <div className="flex flex-col border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/70 min-h-[220px]">
            <div className="px-4 py-3 border-b border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                In-Call Clinical Chat
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl text-xs ${
                    m.senderRole === "doctor"
                      ? "bg-teal-600/25 border border-teal-500/30 ml-6"
                      : "bg-slate-800 border border-slate-700 mr-6"
                  }`}
                >
                  <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                    <span className="font-semibold text-slate-200">
                      {m.senderName}
                    </span>
                    <span>
                      {m.timestamp
                        ? new Date(m.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                  </div>
                  <p className="text-slate-100">{m.message}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message patient..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-teal-600 text-white"
              >
                <SendIcon className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default TelehealthRoom;
