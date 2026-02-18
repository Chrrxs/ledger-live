import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { Check, ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import { cn } from "LLD/utils/cn";
import { TaskRowProps } from "./types";

export const TaskRowView = ({
  id,
  Icon,
  title,
  description,
  tagLabel,
  isCompleted,
  onStartAction,
}: TaskRowProps) => {
  return (
    <ListItem
      data-testid={`finish-onboarding-task-row-${id}`}
      onClick={onStartAction}
      className={cn("rounded-md bg-surface px-16 py-14", {
        "cursor-not-allowed opacity-70": isCompleted,
      })}
    >
      <ListItemLeading>
        <div className="mr-12 flex size-24 items-center justify-center">
          <Icon size="M" color="var(--color-text-base)" />
        </div>
        <ListItemContent>
          <ListItemTitle>{title}</ListItemTitle>
          {!isCompleted && description ? (
            <ListItemDescription>{description}</ListItemDescription>
          ) : null}
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <div className="flex items-center gap-8">
          {tagLabel ? <Tag appearance="gray" size="sm" label={tagLabel} /> : null}
          {isCompleted ? <Check size={24} /> : <ChevronRight size={24} />}
        </div>
      </ListItemTrailing>
    </ListItem>
  );
};
