import { createOpenEarnInfoBottomSheetHandler } from "../CustomHandlers";
import { makeSetEarnInfoBottomSheetAction } from "~/actions/earn";

describe("createOpenEarnInfoBottomSheetHandler", () => {
  it("should dispatch makeSetEarnInfoBottomSheetAction with title and message when params are provided", async () => {
    const dispatch = jest.fn();
    const handler = createOpenEarnInfoBottomSheetHandler(dispatch);

    await handler({
      params: { title: "Earn info title", message: "Earn info message body" },
    });

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(
      makeSetEarnInfoBottomSheetAction({
        title: "Earn info title",
        message: "Earn info message body",
      }),
    );
  });

  it("should dispatch makeSetEarnInfoBottomSheetAction with undefined title and message when params are empty", async () => {
    const dispatch = jest.fn();
    const handler = createOpenEarnInfoBottomSheetHandler(dispatch);

    await handler({ params: {} });

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(
      makeSetEarnInfoBottomSheetAction({
        title: undefined,
        message: undefined,
      }),
    );
  });

  it("should dispatch makeSetEarnInfoBottomSheetAction when params are omitted", async () => {
    const dispatch = jest.fn();
    const handler = createOpenEarnInfoBottomSheetHandler(dispatch);

    await handler({});

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(
      makeSetEarnInfoBottomSheetAction({
        title: undefined,
        message: undefined,
      }),
    );
  });
});
