import { useCertificateStore } from "../store";
import { cn } from "@/lib/utils";
import WizardFooter from "../components/WizardFooter";
import { WORK_AREA_HEIGHT } from "../components/steps";
import CanvasPreview from "./CanvasPreview";
import SettingsPanel from "./SettingsPanel";

const PositionEditor = () => {
  const { setStep } = useCertificateStore();

  return (
    <>
      <div className={cn("grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5", WORK_AREA_HEIGHT)}>
        <CanvasPreview />
        <SettingsPanel />
      </div>

      <WizardFooter
        onBack={() => setStep(1)}
        nextLabel="Preview Result"
        onNext={() => setStep(3)}
        hint="Changes are applied to every certificate."
      />
    </>
  );
};

export default PositionEditor;
