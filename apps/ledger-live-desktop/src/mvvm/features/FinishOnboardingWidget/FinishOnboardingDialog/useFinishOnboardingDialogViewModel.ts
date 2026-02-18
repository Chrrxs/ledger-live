import { useCallback, useMemo } from "react";
import { DeviceModelId, getDeviceModel } from "@ledgerhq/devices";
import { Icons } from "@ledgerhq/react-ui";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { useTranslation } from "react-i18next";
import { useDispatch } from "LLD/hooks/redux";
import { useNavigate } from "react-router";
import { track } from "~/renderer/analytics/segment";
import { openModal } from "~/renderer/actions/modals";
import { AllModalNames } from "~/renderer/modals/types";
import {
  hidePostOnboardingWalletEntryPoint,
  setPostOnboardingActionCompleted,
} from "@ledgerhq/live-common/postOnboarding/actions";
import useFeature from "@ledgerhq/live-common/featureFlags/useFeature";
import useLedgerSyncEntryPointViewModel from "LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel";
import { EntryPoint } from "LLD/features/LedgerSyncEntryPoints/types";
import { useFinishOnboardingState } from "../hooks/useFinishOnboardingState";
import { FinishOnboardingDialogProps, FinishOnboardingDialogViewModel } from "./types";

export const useFinishOnboardingDialogViewModel = ({
  open,
  onOpenChange,
}: FinishOnboardingDialogProps): FinishOnboardingDialogViewModel => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { actionsState, completedCount, totalCount, allCompleted, deviceModelId } =
    useFinishOnboardingState();
  const recoverServices = useFeature("protectServicesDesktop");
  const protectId = recoverServices?.params?.protectId ?? "protect-prod";
  const { openDrawer: openActivationDrawer } = useLedgerSyncEntryPointViewModel({
    entryPoint: EntryPoint.postOnboarding,
    needEligibleDevice: true,
  });
  const fallbackDeviceModelId = deviceModelId ?? DeviceModelId.stax;
  const productName = getDeviceModel(fallbackDeviceModelId).productName;

  const taskRows = useMemo(
    () => [
      {
        id: PostOnboardingActionId.deviceOnboarded,
        title: t("postOnboarding.actions.deviceOnboarded.titleCompleted"),
        isCompleted: true,
        Icon: Icons.LedgerDevices,
        deviceModelId,
      },
      ...actionsState.map(action => {
        const onStartAction = action.completed
          ? undefined
          : () => {
              const openModalCallback = (modalName: AllModalNames) => {
                dispatch(openModal(modalName, { isFromPostOnboardingEntryPoint: true }));
              };
              const navigationCallback = (location: Record<string, unknown> | string) => {
                navigate(location);
              };

              if ("startAction" in action && deviceModelId !== null) {
                action.startAction?.({
                  openModalCallback,
                  navigationCallback,
                  deviceModelId,
                  protectId,
                  openActivationDrawer,
                });
                if (action.buttonLabelForAnalyticsEvent) {
                  track("button_clicked2", {
                    button: action.buttonLabelForAnalyticsEvent,
                    deviceModelId,
                    flow: "post-onboarding",
                  });
                }
              }

              if (action.shouldCompleteOnStart) {
                dispatch(setPostOnboardingActionCompleted({ actionId: action.id }));
                track("User has completed a post-onboarding action", {
                  action: action.id,
                  deviceModelId,
                });
              }
            };

        return {
          id: action.id,
          title: t(action.completed ? action.titleCompleted : action.title),
          description: action.description ? t(action.description, { productName }) : undefined,
          tagLabel: action.tagLabel,
          isCompleted: action.completed,
          Icon: action.Icon,
          deviceModelId,
          onStartAction,
        };
      }),
    ],
    [
      actionsState,
      deviceModelId,
      dispatch,
      navigate,
      openActivationDrawer,
      productName,
      protectId,
      t,
    ],
  );

  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  const handleDone = useCallback(() => {
    dispatch(hidePostOnboardingWalletEntryPoint());
    onOpenChange(false);
  }, [dispatch, onOpenChange]);

  return {
    open,
    onOpenChange,
    title: t("postOnboarding.dialog.title"),
    subtitle: t("postOnboarding.dialog.subtitle"),
    completedCount,
    totalCount,
    allCompleted,
    taskRows,
    skipLabel: t("postOnboarding.dialog.skipForNow"),
    doneLabel: t("postOnboarding.dialog.gotIt"),
    onSkip: handleClose,
    onDone: handleDone,
  };
};
