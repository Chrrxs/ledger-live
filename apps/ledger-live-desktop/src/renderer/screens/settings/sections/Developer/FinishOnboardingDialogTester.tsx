import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { DeviceModelId } from "@ledgerhq/devices";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Flex } from "@ledgerhq/react-ui";
import { useDispatch } from "LLD/hooks/redux";
import { initPostOnboarding } from "@ledgerhq/live-common/postOnboarding/actions";
import { usePostOnboardingContext } from "@ledgerhq/live-common/postOnboarding/hooks/usePostOnboardingContext";
import { FinishOnboardingDialog } from "LLD/features/FinishOnboardingWidget";
import { SettingsSectionRow } from "~/renderer/screens/settings/SettingsSection";

const FinishOnboardingDialogTester = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { getPostOnboardingActionsForDevice } = usePostOnboardingContext();
  const [open, setOpen] = useState(false);

  const openDialogForDevice = useCallback(
    (deviceModelId: DeviceModelId) => {
      const actions = getPostOnboardingActionsForDevice(deviceModelId, false);
      dispatch(
        initPostOnboarding({
          deviceModelId,
          actionsIds: actions.map(action => action.id),
        }),
      );
      setOpen(true);
    },
    [dispatch, getPostOnboardingActionsForDevice],
  );

  const devicesSupportedByPostOnboarding = [
    {
      deviceModelId: DeviceModelId.stax,
      translationKey: "testStaxPostonboarding",
      dataTestId: "finish-onboarding-dialog-tester-stax-button",
    },
    {
      deviceModelId: DeviceModelId.europa,
      translationKey: "testEuropaPostonboarding",
      dataTestId: "finish-onboarding-dialog-tester-europa-button",
    },
    {
      deviceModelId: DeviceModelId.apex,
      translationKey: "testApexPostonboarding",
      dataTestId: "finish-onboarding-dialog-tester-apex-button",
    },
  ];

  return (
    <>
      {devicesSupportedByPostOnboarding.map(({ deviceModelId, translationKey, dataTestId }) => (
        <SettingsSectionRow
          key={`finish-onboarding-dialog-test-row-${deviceModelId}`}
          title={t(`settings.experimental.features.${translationKey}.title`)}
          desc={t("settings.developer.finishOnboardingDialog.description")}
        >
          <Flex flexDirection="row" columnGap={3}>
            <Button
              data-testid={dataTestId}
              onClick={() => openDialogForDevice(deviceModelId)}
              appearance="accent"
              size="sm"
            >
              {t("settings.developer.finishOnboardingDialog.button")}
            </Button>
          </Flex>
        </SettingsSectionRow>
      ))}
      <FinishOnboardingDialog open={open} onOpenChange={setOpen} />
    </>
  );
};

export default FinishOnboardingDialogTester;
