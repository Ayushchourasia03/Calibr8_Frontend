import { useState } from "react";
import { useCalibr8 } from "../../context/Calibr8Context";

/** "Log out of all devices": ends every session of the account, this one included. */
export function SessionsCard() {
  const { logoutEverywhere } = useCalibr8();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setBusy(true);
    setError("");
    try {
      // On success the app returns to the landing page.
      await logoutEverywhere();
    } catch (err) {
      setError(err?.message || "Couldn't log out your other devices. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Sessions</h2>
      <p className="mu">
        Signed in on a shared or lost device, or think someone else has access to
        your account? Log out everywhere to end every session at once.
      </p>
      {error && (
        <p role="alert" className="mu" style={{ color: "#FF8A9B" }}>
          {error}
        </p>
      )}
      {confirming ? (
        <>
          <p className="mu">
            This also logs you out here. You&apos;ll need to sign in again on each device.
          </p>
          <div className="row">
            <button
              className="btn"
              onClick={handleConfirm}
              disabled={busy}
              style={{ color: "#FF8A9B" }}
            >
              {busy ? "Logging out…" : "Log out everywhere"}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setConfirming(false);
                setError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <button className="btn ghost" onClick={() => setConfirming(true)}>
          Log out of all devices
        </button>
      )}
    </div>
  );
}
