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

  it("should throw and not dispatch when no params are provided", async () => {
    const dispatch = jest.fn();
    const handler = createOpenInfoBottomSheetHandler(dispatch);

    await expect(handler({})).rejects.toThrow("Missing params for custom.bottomSheet.info");

    expect(dispatch).not.toHaveBeenCalled();
  });

  it.each([
    {
      params: { title: 123, message: "Earn info message" },
      description: "title is not a string",
    },
    {
      params: { title: "Earn info title", message: true },
      description: "message is not a string",
    },
  ])("should throw and not dispatch when $description", async ({ params }) => {
    const dispatch = jest.fn();
    const handler = createOpenInfoBottomSheetHandler(dispatch);

    await expect(handler({ params })).rejects.toThrow(
      "Invalid params for custom.bottomSheet.info: expected non-empty string 'title' and 'message'.",
    );

    expect(dispatch).not.toHaveBeenCalled();
  });
});
