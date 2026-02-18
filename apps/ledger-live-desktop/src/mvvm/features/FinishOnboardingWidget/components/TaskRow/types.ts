import { DeviceModelId } from "@ledgerhq/devices";
import { PostOnboardingActionId, PostOnboardingAction } from "@ledgerhq/types-live";

export type TaskRowProps = {
  readonly id: PostOnboardingActionId;
  readonly Icon: PostOnboardingAction["Icon"];
  readonly title: string;
  readonly description?: string;
  readonly tagLabel?: string;
  readonly isCompleted: boolean;
  readonly deviceModelId: DeviceModelId | null;
  readonly onStartAction?: () => void;
};
