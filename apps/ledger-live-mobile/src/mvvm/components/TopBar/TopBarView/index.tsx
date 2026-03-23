import React, { useCallback, useMemo } from "react";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import {
  Compass,
  Bell,
  BellNotification,
  Settings,
  Warning,
  Clock
} from "@ledgerhq/lumen-ui-rnative/symbols";
import {
  CustomTopBar,
  TopBarActionIcon,
  useMyLedgerTopBarAction,
} from "LLM/components/CustomTopBar";
import { ICON_SIZE } from "LLM/components/TopBar/const";
import { SyncErrorBottomSheet } from "../components/SyncErrorBottomSheet";
import { useWalletFeaturesConfig } from "@ledgerhq/live-common/featureFlags/walletFeaturesConfig/useWalletFeaturesConfig";
type TopBarViewProps = {
  onMyLedgerPress: () => void;
  onDiscoverPress: () => void;
  onNotificationsPress: () => void;
  onSettingsPress: () => void;
  onTransactionHistoryPress: () => void;
  hasUnreadNotifications: boolean;
  hasAccounts: boolean;
  isSyncError: boolean;
  isSyncPending: boolean;
  listOfErrorAccountNames: string;
  syncAccessibilityLabel: string;
  isSyncDrawerOpen: boolean;
  openSyncDrawer: () => void;
  closeSyncDrawer: () => void;
};

export function TopBarView({
  onMyLedgerPress,
  onDiscoverPress,
  onNotificationsPress,
  onSettingsPress,
  onTransactionHistoryPress,
  hasUnreadNotifications,
  hasAccounts,
  isSyncError,
  isSyncPending,
  listOfErrorAccountNames,
  syncAccessibilityLabel,
  isSyncDrawerOpen,
  openSyncDrawer,
  closeSyncDrawer,
}: Readonly<TopBarViewProps>) {
  const { shouldDisplayOperationsList } = useWalletFeaturesConfig("mobile");
  const myLedgerAction = useMyLedgerTopBarAction(onMyLedgerPress);

  const notificationIcon = useCallback<
    NonNullable<React.ComponentProps<typeof IconButton>["icon"]>
  >(
    ({ size, style }) => {
      const Icon = hasUnreadNotifications ? BellNotification : Bell;
      return <Icon size={size ?? ICON_SIZE} style={style} color="base" />;
    },
    [hasUnreadNotifications],
  );

  const syncIcon = useCallback<NonNullable<React.ComponentProps<typeof IconButton>["icon"]>>(
    ({ size, style }) => <Warning size={size ?? ICON_SIZE} style={style} color="base" />,
    [],
  );

  const discoverIcon = useMemo<TopBarActionIcon>(
    () => ({
      id: "discover",
      icon: Compass,
      callback: onDiscoverPress,
      testID: "topbar-discover",
      accessibilityLabel: "Discover",
    }),
    [onDiscoverPress],
  );

  const leadingIcons = useMemo(
    () =>
      shouldDisplayOperationsList ? [myLedgerAction, discoverIcon] : [myLedgerAction],
    [discoverIcon, myLedgerAction, shouldDisplayOperationsList],
  );

  const baseIcons = useMemo<TopBarActionIcon[]>(
    () => [
      ...(!shouldDisplayOperationsList ? [discoverIcon] : []),
      {
        id: "notifications",
        icon: notificationIcon,
        callback: onNotificationsPress,
        testID: "topbar-notifications",
        accessibilityLabel: "Notifications",
      },
      ...(shouldDisplayOperationsList ? [{
        id: "transaction-history",
        icon: Clock,
        callback: onTransactionHistoryPress,
        testID: "topbar-transaction-history",
        accessibilityLabel: "Transaction History",
      }] : []),
      {
        id: "settings",
        icon: Settings,
        callback: onSettingsPress,
        testID: "topbar-settings",
        accessibilityLabel: "Settings",
      },
    ],
    [
      discoverIcon,
      notificationIcon,
      onNotificationsPress,
      onSettingsPress,
      onTransactionHistoryPress,
      shouldDisplayOperationsList,
    ],
  );

  const trailingIcons = useMemo(() => {
    const shouldShowSyncStatus = hasAccounts && isSyncError;

    if (!shouldShowSyncStatus) {
      return baseIcons;
    }

    const syncStatusIcon: TopBarActionIcon = {
      id: "sync",
      icon: syncIcon,
      callback: openSyncDrawer,
      testID: "topbar-sync",
      accessibilityLabel: syncAccessibilityLabel,
      loading: isSyncPending,
    };

    return [syncStatusIcon, ...baseIcons];
  }, [
    hasAccounts,
    isSyncError,
    syncIcon,
    openSyncDrawer,
    syncAccessibilityLabel,
    isSyncPending,
    baseIcons,
  ]);

  return (
    <>
      <CustomTopBar leadingIcons={leadingIcons} trailingIcons={trailingIcons} />

      <SyncErrorBottomSheet
        isOpen={isSyncDrawerOpen}
        onClose={closeSyncDrawer}
        listOfErrorAccountNames={listOfErrorAccountNames}
      />
    </>
  );
}
