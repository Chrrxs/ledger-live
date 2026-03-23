import AccountBalanceSummaryFooter from "./AccountBalanceSummaryFooter";
import ModularDrawerAddAccountFlowManager from "./ModularDrawerAddAccountFlowManager";
import accountHeaderManageActions from "./AccountHeaderManageActions";
import SendStepRecipient from "./SendStepRecipient";
import SendStepAmount from "./SendStepAmount";
import operationDetails from "./operationDetails";
import StepSummaryPostAlert from "./StepSummaryPostAlert";
import type { AleoFamily } from "./types";

const family: AleoFamily = {
  AccountBalanceSummaryFooter,
  ModularDrawerAddAccountFlowManager,
  SendStepRecipient,
  accountHeaderManageActions,
  operationDetails,
  SendStepAmount,
  StepSummaryPostAlert,
};

export default family;
