import React from "react";
import { Trans, useTranslation } from "react-i18next";
import styled from "styled-components";
import TrackPage from "~/renderer/analytics/TrackPage";
import Box from "~/renderer/components/Box";
import { useGetSwapTrackingProperties } from "../../utils/index";
import { BoxedIcon, Text } from "@ledgerhq/react-ui";
import ErrorIcon from "~/renderer/components/ErrorIcon";
import times from "lodash/times";
import random from "lodash/random";
import get from "lodash/get";

const ContentBox = styled(Box)`
  display: flex;
  justify-content: center;
  height: 100%;
`;

const Logo = styled(Box)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: ${p => p.theme.colors.alertRed};
`;

const ErrorTitle = styled(Text).attrs({
  variant: "paragraph",
  fontWeight: "semiBold",
  color: "neutral.c100",
  textAlign: "center",
  fontSize: 6,
})`
  user-select: text;
  margin-bottom: 10px;
  margin-top: 20px;
`;

const ErrorDescription = styled(Text).attrs({
  variant: "paragraph",
  color: "neutral.c70",
  textAlign: "center",
  fontSize: 4,
  whiteSpace: "pre-wrap",
})`
  user-select: text;
`;

type ContentConfig = {
  titleKey: string;
  descriptionKey: string;
  getDescriptionParams?: () => Record<string, string>;
};

const MESSAGE_KEY_CONFIG: Record<string, ContentConfig> = {
  WRONG_OR_EXPIRED_RATE_ID: {
    titleKey: "errors.SwapRateExpiredError.title",
    descriptionKey: "errors.SwapRateExpiredError.description",
  },
  TRANSACTION_CANNOT_BE_CREATED: {
    titleKey: "errors.TransactionCannotBeCreated.title",
    descriptionKey: "errors.TransactionCannotBeCreated.description",
    getDescriptionParams: () => ({ randomCode: generateRandomString() }),
  },
  SWAP_QUOTE_LOW_LIQUIDITY: {
    titleKey: "errors.SwapQuoteLowLiquidity.title",
    descriptionKey: "errors.SwapQuoteLowLiquidity.description",
  },
};

const DEFAULT_CONTENT: ContentConfig = {
  titleKey: "swap2.webviewErrorDrawer.title",
  descriptionKey: "swap2.webviewErrorDrawer.description",
};

/** Props type: drawer passes the error object (spread), so we accept Error or an error-like object. */
export type WebviewErrorDrawerProps = Error | (Partial<Error> & { cause?: unknown });

export default function WebviewErrorDrawer(error?: WebviewErrorDrawerProps) {
  const { t } = useTranslation();
  const swapDefaultTrack = useGetSwapTrackingProperties();
  const swapCode = getString(get(error, "cause.swapCode"));
  const correlationId = getString(get(error, "cause.correlationId"));
  const errorMessage = getString(get(error, "cause.message"));
  const messageKey = getString(
    get(error, "cause.response.data.error.messageKey") ?? get(error, "cause.messageKey"),
  );

  const content = (messageKey && MESSAGE_KEY_CONFIG[messageKey]) || DEFAULT_CONTENT;
  const descriptionParams = content.getDescriptionParams?.();
  const description = descriptionParams
    ? t(content.descriptionKey, descriptionParams)
    : content.descriptionKey;

  return (
    <ContentBox>
      <TrackPage category="Swap" name="Webview error drawer" {...swapDefaultTrack} {...error} />
      <Box mt={3} flow={4} mx={5}>
        <Logo>
          <Box alignSelf="center">
            <BoxedIcon
              Icon={() => <ErrorIcon error={error} size={24} />}
              size={64}
              iconSize={24}
              iconColor={"neutral.c100"}
            />
          </Box>
        </Logo>
        <ErrorTitle>
          <Trans i18nKey={content.titleKey} />
        </ErrorTitle>
        <ErrorDescription>
          {descriptionParams ? description : <Trans i18nKey={description} />}
          <ErrorCodeSection
            messageKey={messageKey}
            swapCode={swapCode}
            correlationId={correlationId}
            errorMessage={errorMessage}
          />
        </ErrorDescription>
      </Box>
    </ContentBox>
  );
}

function ErrorCodeSection({
  messageKey,
  swapCode,
  correlationId,
  errorMessage,
}: {
  messageKey: string | undefined;
  swapCode: string | undefined;
  correlationId: string | undefined;
  errorMessage: string | undefined | undefined;
}) {
  if (messageKey) return null;

  return (
    <>
      {swapCode && <SwapCodeBlock swapCode={swapCode} />}
      {correlationId && (
        <Trans mr={2} i18nKey="swap2.webviewErrorDrawer.correlationId" values={{ correlationId }} />
      )}
      {errorMessage && (
        <Trans
          mr={2}
          i18nKey="swap2.webviewErrorDrawer.message"
          values={{ message: errorMessage }}
        />
      )}
    </>
  );
}

function SwapCodeBlock({ swapCode }: { swapCode: string }) {
  if (swapCode === "swap010") {
    return <Trans i18nKey="errors.PayinExtraIdError.message" />;
  }

  return <Trans mr={2} i18nKey="swap2.webviewErrorDrawer.code" values={{ errorCode: swapCode }} />;
}

function getString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function generateRandomString(numberOfChars: number = 4) {
  return times(numberOfChars, () => random(35).toString(36))
    .join("")
    .toUpperCase();
}
