import { useState } from "react";
import { ArrowLeft, MapPin } from "lucide-react";
import type { PatientProfile } from "../types";

interface LocationMonitoringViewProps {
  patient: PatientProfile;
  onBack: () => void;
}

export function LocationMonitoringView({ patient, onBack }: LocationMonitoringViewProps) {
  const [feedback, setFeedback] = useState("");
  const latitude = patient.currentLatitude;
  const longitude = patient.currentLongitude;
  const hasCoordinates = Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180;
  const coordinates = hasCoordinates ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` : "";

  async function copyCoordinates() {
    try {
      await navigator.clipboard.writeText(coordinates);
      setFeedback("Coordinates copied.");
    } catch {
      setFeedback("Copying is unavailable on this device. You can select the coordinates above.");
    }
  }

  return (
    <section className="grid max-w-3xl gap-4">
      <button type="button" onClick={onBack} className="flex min-h-11 w-fit items-center gap-2 font-bold">
        <ArrowLeft size={18} aria-hidden="true" /> Back to alerts
      </button>
      <h2 className="text-2xl font-extrabold">Recorded Location</h2>
      <div className="ms-glass ms-glass--blue grid gap-3 rounded-2xl border border-slate-200 p-5">
        <MapPin aria-hidden="true" size={26} />
        {patient.lastKnownLocation && <p>{patient.lastKnownLocation}</p>}
        {hasCoordinates ? <>
          <p className="font-mono tabular-nums">{coordinates}</p>
          <button type="button" className="ms-action w-fit" onClick={copyCoordinates}>
            Copy coordinates
          </button>
        </> : <p>No coordinates have been recorded for this patient.</p>}
        {patient.lastLocationUpdate && <p className="text-sm text-slate-600">{patient.lastLocationUpdate}</p>}
        {feedback && <p role="status">{feedback}</p>}
      </div>
    </section>
  );
}
