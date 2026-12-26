export type WizardStep = 1 | 2 | 3;

export const WIZARD_STEPS: Array<{ step: WizardStep; label: string }> = [
  { step: 1, label: "Data & Template" },
  { step: 2, label: "Set Position" },
  { step: 3, label: "Preview & Download" },
];

/**
 * Height of the panels on large screens: what is left of the window, but never
 * so little that they turn into small scrolling boxes. Short screens scroll
 * the page instead.
 */
export const WORK_AREA_HEIGHT = "lg:h-[max(40rem,calc(100dvh-19rem))]";
