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
});
