import React from "react";
import { AleoCustomModal } from "../constants";
import type { ModalProps } from "../modals/send/types";
import AleoSendModal from "../modals/send";

const SelfTransferModal = (props: ModalProps) => {
  return <AleoSendModal name={AleoCustomModal.SELF_TRANSFER} {...props} />;
};

export default SelfTransferModal;
