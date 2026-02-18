import { TaskRowProps } from "../components/TaskRow/types";

export type FinishOnboardingDialogProps = {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
};

export type FinishOnboardingDialogViewModel = {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly subtitle: string;
  readonly completedCount: number;
  readonly totalCount: number;
  readonly allCompleted: boolean;
  readonly taskRows: TaskRowProps[];
  readonly skipLabel: string;
  readonly doneLabel: string;
  readonly onSkip: () => void;
  readonly onDone: () => void;
};
