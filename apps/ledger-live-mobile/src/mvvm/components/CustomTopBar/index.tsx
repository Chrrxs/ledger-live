import React from "react";
import { Box, IconButton } from "@ledgerhq/lumen-ui-rnative";
import { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import type { TopBarActionIcon } from "./useMyLedgerTopBarAction";

export type { TopBarActionIcon } from "./useMyLedgerTopBarAction";
export { useMyLedgerTopBarAction } from "./useMyLedgerTopBarAction";

type CustomTopBarProps = {
  leadingIcons: readonly TopBarActionIcon[];
  trailingIcons: readonly TopBarActionIcon[];
};

export function CustomTopBar({ leadingIcons, trailingIcons }: Readonly<CustomTopBarProps>) {
  return (
    <Box lx={rowLx}>
      <Box lx={leftGroupLx}>
        {leadingIcons.map(item => (
          <IconButton
            key={item.id}
            onPress={item.callback}
            testID={item.testID}
            accessibilityLabel={item.accessibilityLabel}
            appearance="transparent"
            icon={item.icon}
            size="md"
            loading={item.loading}
          />
        ))}
      </Box>

      <Box lx={rightGroupLx}>
        {trailingIcons.map(item => (
          <IconButton
            key={item.id}
            onPress={item.callback}
            testID={item.testID}
            accessibilityLabel={item.accessibilityLabel}
            appearance="transparent"
            icon={item.icon}
            size="md"
            loading={item.loading}
          />
        ))}
      </Box>
    </Box>
  );
}

const rowLx: LumenViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  width: "full",
  justifyContent: "space-between",
};

const leftGroupLx: LumenViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: "s8",
};

const rightGroupLx: LumenViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: "s8",
};
