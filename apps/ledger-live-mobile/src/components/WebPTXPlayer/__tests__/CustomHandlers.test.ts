import { createOpenInfoBottomSheetHandler } from "../CustomHandlers";
import { makeSetEarnInfoBottomSheetAction } from "~/actions/earn";

describe("createOpenInfoBottomSheetHandler", () => {
  it("should dispatch makeSetEarnInfoBottomSheetAction with title and message when params are provided", async () => {
    const dispatch = jest.fn();
    const handler = createOpenInfoBottomSheetHandler(dispatch);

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
});
