import React from "react";
import { FinishOnboardingDialogProps } from "./types";
import { useFinishOnboardingDialogViewModel } from "./useFinishOnboardingDialogViewModel";
import { FinishOnboardingDialogView } from "./FinishOnboardingDialogView";

export const FinishOnboardingDialog = (props: FinishOnboardingDialogProps) => {
  const viewModel = useFinishOnboardingDialogViewModel(props);

  return <FinishOnboardingDialogView {...viewModel} />;
};
