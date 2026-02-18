import React from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Stepper,
} from "@ledgerhq/lumen-ui-react";
import { TaskRow } from "../components/TaskRow";
import { FinishOnboardingDialogViewModel } from "./types";

export const FinishOnboardingDialogView = ({
  open,
  onOpenChange,
  title,
  subtitle,
  completedCount,
  totalCount,
  allCompleted,
  taskRows,
  skipLabel,
  doneLabel,
  onSkip,
  onDone,
}: FinishOnboardingDialogViewModel) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} height="hug">
      <DialogContent data-testid="finish-onboarding-dialog-content">
        <DialogHeader appearance="compact" title={title} onClose={onSkip} />
        <DialogBody className="px-16!">
          <div className="mb-24 flex items-center gap-12">
            <Stepper
              currentStep={completedCount}
              totalSteps={totalCount}
              label={`${completedCount}/${totalCount}`}
            />
            <div className="flex flex-col gap-2">
              <p className="heading-5 text-base">{title}</p>
              <p className="body-2 text-muted">{subtitle}</p>
            </div>
          </div>
          <div className="flex flex-col gap-8">
            {taskRows.map(task => (
              <TaskRow key={task.id} {...task} />
            ))}
          </div>
        </DialogBody>
        <DialogFooter className="justify-center">
          {allCompleted ? (
            <Button appearance="no-background" size="sm" onClick={onDone}>
              {doneLabel}
            </Button>
          ) : (
            <Button appearance="no-background" size="sm" onClick={onSkip}>
              {skipLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
