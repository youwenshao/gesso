import { Capture } from "./capture";
import { Consult } from "./consult";
import { Report } from "./report";

/**
 * Frozen shell. Capture, Report, and Consult coordinate through modules they own.
 * Do not add flow logic here.
 */
export default function App() {
  return (
    <div className="app">
      <Capture />
      <Report />
      <Consult />
    </div>
  );
}
