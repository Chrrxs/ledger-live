import React from "react";
import { TaskRowProps } from "./types";
import { TaskRowView } from "./TaskRowView";

export const TaskRow = (props: TaskRowProps) => {
  return <TaskRowView {...props} />;
};
