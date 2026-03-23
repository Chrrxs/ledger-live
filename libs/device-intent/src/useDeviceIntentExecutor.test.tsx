/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import { NEVER, Observable, Subject, of } from "rxjs";
import type {
  DeviceConnectionResult,
  DeviceExtractedContext,
  Intent,
  RequiredDeviceContext,
} from "./core";
import type {
  DeviceIntentExecutorStateMachine,
  StateMachineListeners,
} from "./DeviceIntentExecutorStateMachine";
import type { DeviceIntentExecutorProps } from "./executor";
import {
  useDeviceIntentExecutor,
  type DeviceIntentExecutorHookState,
} from "./useDeviceIntentExecutor";

// ---- Mocks ----

jest.mock("@ledgerhq/device-management-kit", () => ({
  DeviceStatus: { NOT_CONNECTED: "not-connected" },
}));

// ---- Test helpers ----

const makeIntent = (
  job: () => Observable<unknown> = () => NEVER,
): Intent<unknown, unknown, unknown> => ({
  uuid: "intent-1",
  label: "test-intent",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: job as Intent<unknown, unknown, unknown>["job"],
  component: ({ jobState }: { jobState: unknown }) => (
    <div data-testid="intent-component">{String(jobState)}</div>
  ),
  input: undefined,
});

const makeConnectionResult = (sessionId = "session-1"): DeviceConnectionResult => {
  const sessionStateSubject = new Subject<{ deviceStatus: string }>();
  return {
    dmk: {
      getDeviceSessionState: jest.fn(() => sessionStateSubject.asObservable()),
    } as unknown as DeviceConnectionResult["dmk"],
    sessionId,
    compatDeviceId: "compat-1" as unknown as DeviceConnectionResult["compatDeviceId"],
    _sessionStateSubject: sessionStateSubject,
  } as DeviceConnectionResult & { _sessionStateSubject: Subject<{ deviceStatus: string }> };
};

const makeExtractedContext = (): DeviceExtractedContext => ({
  currentOsVersion: "2.0.0",
  osUpdateAvailable: false,
  currentAppName: "Ethereum",
  currentAppVersion: "1.10.0",
});

const defaultRequiredContext: RequiredDeviceContext = {
  appName: "Ethereum",
  dependencies: [],
  requireLatestFirmware: false,
  allowPartialDependencies: false,
};

type TestProps = DeviceIntentExecutorProps<unknown, unknown, unknown>;

function makeProps(overrides: Partial<TestProps> = {}): TestProps {
  return {
    deviceConnectionParams: { acceptedDeviceModelIds: [] },
    requiredDeviceContext: defaultRequiredContext,
    onExecutorStateChanged: jest.fn(),
    intent: makeIntent(),
    intentComponentExtraProps: undefined,
    onIntentJobStateChanged: jest.fn(),
    onIntentJobComplete: jest.fn(),
    onIntentJobError: jest.fn(),
    enabled: true,
    cancellableUI: false,
    cancelIntentRequestId: undefined,
    ...overrides,
  };
}

type HookState = DeviceIntentExecutorHookState<unknown, unknown, unknown> | null;

// ---- Tests ----

describe("useDeviceIntentExecutor (integration)", () => {
  describe("GIVEN enabled is true", () => {
    it("THEN the hook returns phase deviceConnection on mount", () => {
      const props = makeProps();
      const { result } = renderHook(() => useDeviceIntentExecutor(props));
      expect(result.current).not.toBeNull();
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceConnection");
    });

    it("THEN onExecutorStateChanged is called with connectingDevice", () => {
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props));
      expect(props.onExecutorStateChanged).toHaveBeenCalledWith({ type: "connectingDevice" });
    });
  });

  describe("GIVEN enabled is false", () => {
    it("THEN the hook returns null", () => {
      const props = makeProps({ enabled: false });
      const { result } = renderHook(() => useDeviceIntentExecutor(props));
      expect(result.current).toBeNull();
    });
  });

  describe("GIVEN the hook is in deviceConnection phase", () => {
    it("WHEN onConnected is called THEN it transitions to deviceInitialization", () => {
      const props = makeProps();
      const { result } = renderHook(() => useDeviceIntentExecutor(props));
      const state = result.current as Extract<HookState, { phase: "deviceConnection" }>;

      const connectionResult = makeConnectionResult();
      act(() => state.onConnected(connectionResult));

      const updated = result.current as Exclude<HookState, null>;
      expect(updated.phase).toBe("deviceInitialization");
    });

    it("WHEN onError is called THEN it transitions to connectionError", () => {
      const props = makeProps();
      const { result } = renderHook(() => useDeviceIntentExecutor(props));
      const state = result.current as Extract<HookState, { phase: "deviceConnection" }>;

      const err = new Error("connection failed");
      act(() => state.onError(err));

      const updated = result.current as Extract<HookState, { phase: "connectionError" }>;
      expect(updated.phase).toBe("connectionError");
      expect(updated.error).toBe(err);
    });
  });

  describe("GIVEN the hook is in connectionError phase", () => {
    it("WHEN onRetry is called THEN it transitions back to deviceConnection", () => {
      const props = makeProps();
      const { result } = renderHook(() => useDeviceIntentExecutor(props));

      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onError(
          new Error("fail"),
        );
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("connectionError");

      act(() => {
        (result.current as Extract<HookState, { phase: "connectionError" }>).onRetry();
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceConnection");
    });
  });

  describe("GIVEN the hook is in deviceInitialization phase", () => {
    it("WHEN onContextInitialized is called THEN it transitions to intentExecution", () => {
      const props = makeProps({ intent: makeIntent(() => NEVER) });
      const { result } = renderHook(() => useDeviceIntentExecutor(props));

      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          makeConnectionResult(),
        );
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceInitialization");

      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("intentExecution");
    });

    it("WHEN onError is called THEN it transitions to initializationError", () => {
      const props = makeProps();
      const { result } = renderHook(() => useDeviceIntentExecutor(props));

      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          makeConnectionResult(),
        );
      });

      const err = new Error("init failed");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceInitialization" }>).onError(err);
      });

      const updated = result.current as Extract<HookState, { phase: "initializationError" }>;
      expect(updated.phase).toBe("initializationError");
      expect(updated.error).toBe(err);
    });
  });

  describe("GIVEN the hook is in intentExecution phase", () => {
    function driveToExecution(props: TestProps) {
      const hookRef = renderHook(() => useDeviceIntentExecutor(props));
      const connectionResult = makeConnectionResult();
      act(() => {
        (hookRef.result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          hookRef.result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      return { hookRef, connectionResult };
    }

    it("THEN intentComponent and intentComponentExtraProps are provided", () => {
      const intent = makeIntent(() => NEVER);
      const props = makeProps({ intent, intentComponentExtraProps: { foo: "bar" } });
      const { hookRef } = driveToExecution(props);

      const state = hookRef.result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.intentComponent).toBe(intent.component);
      expect(state.intentComponentExtraProps).toEqual({ foo: "bar" });
    });

    it("WHEN the job emits THEN jobState is updated and onIntentJobStateChanged is called", async () => {
      const subject = new Subject<unknown>();
      const props = makeProps({ intent: makeIntent(() => subject.asObservable()) });
      const { hookRef } = driveToExecution(props);

      await act(async () => {
        subject.next({ step: "running" });
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      const state = hookRef.result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.jobState).toEqual({ step: "running" });
      expect(props.onIntentJobStateChanged).toHaveBeenCalledWith({ step: "running" });
    });

    it("WHEN the job completes THEN it transitions to idle and onIntentJobComplete is called", async () => {
      const props = makeProps({ intent: makeIntent(() => of("done")) });
      const { hookRef } = driveToExecution(props);

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect((hookRef.result.current as Exclude<HookState, null>).phase).toBe("idle");
      expect(props.onIntentJobComplete).toHaveBeenCalled();
    });

    it("WHEN the job completes THEN idle includes lastIntentSnapshot with the last job state", async () => {
      const intent = makeIntent(() => of("final-state"));
      const props = makeProps({ intent, intentComponentExtraProps: { extra: 42 } });
      const { hookRef } = driveToExecution(props);

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      const state = hookRef.result.current as Extract<HookState, { phase: "idle" }>;
      expect(state.phase).toBe("idle");
      expect(state.lastIntentSnapshot).not.toBeNull();
      expect(state.lastIntentSnapshot!.intentComponent).toBe(intent.component);
      expect(state.lastIntentSnapshot!.jobState).toBe("final-state");
      expect(state.lastIntentSnapshot!.intentComponentExtraProps).toEqual({ extra: 42 });
    });

    it("WHEN jobState is undefined before first emission THEN intentExecution reflects undefined", () => {
      const props = makeProps({ intent: makeIntent(() => NEVER) });
      const { hookRef } = driveToExecution(props);

      const state = hookRef.result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.phase).toBe("intentExecution");
      expect(state.jobState).toBeUndefined();
    });
  });

  describe("device disconnection monitoring", () => {
    it("WHEN the device emits NOT_CONNECTED THEN the hook transitions to connectionError", () => {
      const props = makeProps({ intent: makeIntent(() => NEVER) });
      const { result } = renderHook(() => useDeviceIntentExecutor(props));

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceInitialization");

      act(() => {
        const subject = (connectionResult as unknown as { _sessionStateSubject: Subject<unknown> })
          ._sessionStateSubject;
        subject.next({ deviceStatus: "not-connected" });
      });

      expect((result.current as Exclude<HookState, null>).phase).toBe("connectionError");
    });

    it("WHEN the device disconnects and reconnects THEN a new subscription is made", () => {
      const props = makeProps({ intent: makeIntent(() => NEVER) });
      const { result } = renderHook(() => useDeviceIntentExecutor(props));

      const connectionResult1 = makeConnectionResult("session-1");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult1,
        );
      });
      expect(connectionResult1.dmk.getDeviceSessionState).toHaveBeenCalledWith({
        sessionId: "session-1",
      });

      act(() => {
        (
          connectionResult1 as unknown as { _sessionStateSubject: Subject<unknown> }
        )._sessionStateSubject.next({ deviceStatus: "not-connected" });
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("connectionError");

      act(() => {
        (result.current as Extract<HookState, { phase: "connectionError" }>).onRetry();
      });

      const connectionResult2 = makeConnectionResult("session-2");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult2,
        );
      });
      expect(connectionResult2.dmk.getDeviceSessionState).toHaveBeenCalledWith({
        sessionId: "session-2",
      });
    });
  });

  describe("props -> SM actions: combined effect", () => {
    it("WHEN intent changes from idle THEN it transitions to intentExecution", () => {
      const props = makeProps({ intent: makeIntent(() => of("done")) });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("idle");

      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, intent: newIntent } });

      expect((result.current as Exclude<HookState, null>).phase).toBe("intentExecution");
    });

    it("WHEN intent changes from idle THEN jobState is reset to undefined (not stale from previous intent)", () => {
      const props = makeProps({ intent: makeIntent(() => of("old-state")) });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("idle");

      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, intent: newIntent } });

      const state = result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.phase).toBe("intentExecution");
      expect(state.jobState).toBeUndefined();
    });

    it("WHEN requiredDeviceContext changes from idle THEN it transitions to deviceInitialization", () => {
      const props = makeProps({ intent: makeIntent(() => of("done")) });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("idle");

      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      rerender({ p: { ...props, requiredDeviceContext: newContext } });

      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceInitialization");
    });

    it("WHEN both requiredDeviceContext and intent change simultaneously from idle THEN context is dispatched first (transitions to deviceInitialization, not intentError)", () => {
      const props = makeProps({ intent: makeIntent(() => of("done")) });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("idle");

      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, requiredDeviceContext: newContext, intent: newIntent } });

      // If context was dispatched first: idle -> deviceInitialization (via SET_REQUIRED_CONTEXT)
      // then SET_INTENT is absorbed as a self-transition.
      // If intent was dispatched first: idle -> intentExecution (wrong context!)
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceInitialization");
    });
  });

  describe("cancelIntentRequestId", () => {
    it("WHEN cancelIntentRequestId changes to a new value THEN the intent is stopped", () => {
      const subject = new Subject<unknown>();
      const props = makeProps({ intent: makeIntent(() => subject.asObservable()) });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });
      expect((result.current as Exclude<HookState, null>).phase).toBe("intentExecution");

      rerender({ p: { ...props, cancelIntentRequestId: "cancel-1" } });

      expect((result.current as Exclude<HookState, null>).phase).toBe("idle");
    });

    it("WHEN intent is cancelled THEN idle includes lastIntentSnapshot with the execution state at time of cancellation", async () => {
      const subject = new Subject<unknown>();
      const intent = makeIntent(() => subject.asObservable());
      const props = makeProps({ intent, intentComponentExtraProps: { x: 1 } });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(makeExtractedContext());
      });

      await act(async () => {
        subject.next("in-progress");
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      rerender({ p: { ...props, cancelIntentRequestId: "cancel-1" } });

      const state = result.current as Extract<HookState, { phase: "idle" }>;
      expect(state.phase).toBe("idle");
      expect(state.lastIntentSnapshot).not.toBeNull();
      expect(state.lastIntentSnapshot!.intentComponent).toBe(intent.component);
      expect(state.lastIntentSnapshot!.jobState).toBe("in-progress");
      expect(state.lastIntentSnapshot!.intentComponentExtraProps).toEqual({ x: 1 });
    });
  });

  describe("enabled toggling", () => {
    it("WHEN enabled changes from true to false THEN the hook returns null", () => {
      const props = makeProps();
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      expect(result.current).not.toBeNull();

      rerender({ p: { ...props, enabled: false } });
      expect(result.current).toBeNull();
    });

    it("WHEN enabled changes from false to true THEN a fresh SM is created starting at deviceConnection", () => {
      const props = makeProps({ enabled: false });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      expect(result.current).toBeNull();

      rerender({ p: { ...props, enabled: true } });
      expect(result.current).not.toBeNull();
      expect((result.current as Exclude<HookState, null>).phase).toBe("deviceConnection");
    });
  });

  describe("callback forwarding", () => {
    it("WHEN onExecutorStateChanged prop changes between renders THEN the latest callback is called", () => {
      const firstCallback = jest.fn();
      const secondCallback = jest.fn();
      const props = makeProps({ onExecutorStateChanged: firstCallback });
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p),
        { initialProps: { p: props } },
      );

      // First callback should have been called on mount
      expect(firstCallback).toHaveBeenCalledWith({ type: "connectingDevice" });

      // Update the callback prop
      rerender({ p: { ...props, onExecutorStateChanged: secondCallback } });

      // Trigger a transition
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onError(
          new Error("fail"),
        );
      });

      // The second (latest) callback should be called, not the first
      expect(secondCallback).toHaveBeenCalledWith(
        expect.objectContaining({ type: "connectingDeviceError" }),
      );
    });
  });
});

// ---- Unit tests (mocked SM) ----

function makeMockSM(): jest.Mocked<DeviceIntentExecutorStateMachine<unknown, unknown, unknown>> {
  return {
    deviceConnected: jest.fn(),
    connectionError: jest.fn(),
    deviceContextInitialized: jest.fn(),
    initializationError: jest.fn(),
    deviceDisconnected: jest.fn(),
    retry: jest.fn(),
    setIntent: jest.fn(),
    setRequiredContext: jest.fn(),
    stopIntent: jest.fn(),
    stop: jest.fn(),
  };
}

type MockSMClass = jest.Mock & {
  lastInstance: jest.Mocked<DeviceIntentExecutorStateMachine<unknown, unknown, unknown>> | null;
  lastListeners: StateMachineListeners<unknown, unknown, unknown> | null;
};

function makeMockSMClass(): MockSMClass {
  const cls = jest.fn().mockImplementation(function (
    this: DeviceIntentExecutorStateMachine<unknown, unknown, unknown>,
    params: {
      listeners: StateMachineListeners<unknown, unknown, unknown>;
    },
  ) {
    const mock = makeMockSM();
    cls.lastInstance = mock;
    cls.lastListeners = params.listeners;
    Object.assign(this, mock);
  }) as unknown as MockSMClass;
  cls.lastInstance = null;
  cls.lastListeners = null;
  return cls;
}

describe("useDeviceIntentExecutor (unit)", () => {
  describe("SM lifecycle", () => {
    it("WHEN enabled is true THEN the SM is constructed with the correct params", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      expect(SMClass).toHaveBeenCalledTimes(1);
      expect(SMClass).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceConnectionParams: props.deviceConnectionParams,
          requiredDeviceContext: props.requiredDeviceContext,
          intent: props.intent,
          listeners: expect.any(Object),
        }),
      );
    });

    it("WHEN enabled is false THEN no SM is constructed", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps({ enabled: false });
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      expect(SMClass).not.toHaveBeenCalled();
    });

    it("WHEN enabled transitions from true to false THEN sm.stop() is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      const instance = SMClass.lastInstance!;
      expect(instance.stop).not.toHaveBeenCalled();

      rerender({ p: { ...props, enabled: false } });
      expect(instance.stop).toHaveBeenCalled();
    });

    it("WHEN enabled transitions from false to true THEN a new SM is constructed", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps({ enabled: false });
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      expect(SMClass).not.toHaveBeenCalled();

      rerender({ p: { ...props, enabled: true } });
      expect(SMClass).toHaveBeenCalledTimes(1);
    });

    it("WHEN the hook unmounts THEN sm.stop() is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { unmount } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const instance = SMClass.lastInstance!;
      expect(instance.stop).not.toHaveBeenCalled();

      unmount();
      expect(instance.stop).toHaveBeenCalled();
    });
  });

  describe("callback forwarding to SM", () => {
    it("WHEN onConnected is called THEN sm.deviceConnected is called with the connection result", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });

      expect(SMClass.lastInstance!.deviceConnected).toHaveBeenCalledWith(connectionResult);
    });

    it("WHEN onError (connection) is called THEN sm.connectionError is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const err = new Error("fail");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onError(err);
      });

      expect(SMClass.lastInstance!.connectionError).toHaveBeenCalledWith(err);
    });

    it("WHEN onContextInitialized is called THEN sm.deviceContextInitialized is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        const connectionResult = makeConnectionResult();
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
        SMClass.lastListeners!.onExecutorStateChanged({ type: "initializingDeviceContext" });
      });

      const ctx = makeExtractedContext();
      act(() => {
        (
          result.current as Extract<HookState, { phase: "deviceInitialization" }>
        ).onContextInitialized(ctx);
      });

      expect(SMClass.lastInstance!.deviceContextInitialized).toHaveBeenCalledWith(ctx);
    });

    it("WHEN onError (initialization) is called THEN sm.initializationError is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        const connectionResult = makeConnectionResult();
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
        SMClass.lastListeners!.onExecutorStateChanged({ type: "initializingDeviceContext" });
      });

      const err = new Error("init fail");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceInitialization" }>).onError(err);
      });

      expect(SMClass.lastInstance!.initializationError).toHaveBeenCalledWith(err);
    });

    it("WHEN onRetry is called THEN sm.retry is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({
          type: "connectingDeviceError",
          error: new Error("fail"),
        });
      });

      act(() => {
        (result.current as Extract<HookState, { phase: "connectionError" }>).onRetry();
      });

      expect(SMClass.lastInstance!.retry).toHaveBeenCalled();
    });
  });

  describe("SM listener -> internal state side effects", () => {
    it("WHEN SM emits executingIntent THEN latestJobState is reset to undefined", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        SMClass.lastListeners!.onIntentJobStateChanged(props.intent, "some-state");
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "executingIntent" });
      });

      const state = result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.jobState).toBeUndefined();
    });

    it("WHEN SM emits executingIntent THEN lastIntentSnapshot is initialized with the current intent component", () => {
      const SMClass = makeMockSMClass();
      const intent = makeIntent(() => NEVER);
      const props = makeProps({ intent, intentComponentExtraProps: { x: 1 } });
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "executingIntent" });
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "idle" });
      });

      const state = result.current as Extract<HookState, { phase: "idle" }>;
      expect(state.lastIntentSnapshot).toEqual({
        intentComponent: intent.component,
        jobState: undefined,
        intentComponentExtraProps: { x: 1 },
      });
    });

    it("WHEN SM emits connectingDevice THEN connectionResult and latestJobState are reset", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
        SMClass.lastListeners!.onExecutorStateChanged({ type: "initializingDeviceContext" });
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "connectingDevice" });
      });

      const state = result.current as Extract<HookState, { phase: "deviceConnection" }>;
      expect(state.phase).toBe("deviceConnection");
    });

    it("WHEN SM emits connectingDeviceError THEN connectionResult and latestJobState are reset", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
        SMClass.lastListeners!.onExecutorStateChanged({ type: "initializingDeviceContext" });
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({
          type: "connectingDeviceError",
          error: new Error("disconnected"),
        });
      });

      const state = result.current as Extract<HookState, { phase: "connectionError" }>;
      expect(state.phase).toBe("connectionError");
    });

    it("WHEN SM emits onIntentJobStateChanged THEN lastIntentSnapshot is updated with the latest jobState", () => {
      const SMClass = makeMockSMClass();
      const intent = makeIntent(() => NEVER);
      const props = makeProps({ intent, intentComponentExtraProps: { y: 2 } });
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "executingIntent" });
      });

      act(() => {
        SMClass.lastListeners!.onIntentJobStateChanged(intent, "step-1");
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "idle" });
      });

      const state = result.current as Extract<HookState, { phase: "idle" }>;
      expect(state.lastIntentSnapshot).toEqual({
        intentComponent: intent.component,
        jobState: "step-1",
        intentComponentExtraProps: { y: 2 },
      });
    });
  });

  describe("SM listener -> prop callback forwarding", () => {
    it("WHEN SM emits onExecutorStateChanged THEN the prop callback is forwarded", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "connectingDevice" });
      });

      expect(props.onExecutorStateChanged).toHaveBeenCalledWith({ type: "connectingDevice" });
    });

    it("WHEN SM emits onIntentJobStateChanged THEN the prop callback is forwarded", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      act(() => {
        SMClass.lastListeners!.onIntentJobStateChanged(props.intent, { step: "running" });
      });

      expect(props.onIntentJobStateChanged).toHaveBeenCalledWith({ step: "running" });
    });

    it("WHEN SM emits onIntentJobComplete THEN the prop callback is forwarded", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      act(() => {
        SMClass.lastListeners!.onIntentJobComplete(props.intent);
      });

      expect(props.onIntentJobComplete).toHaveBeenCalled();
    });

    it("WHEN SM emits onIntentJobError THEN the prop callback is forwarded", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      const error = new Error("job failed");
      act(() => {
        SMClass.lastListeners!.onIntentJobError(props.intent, error);
      });

      expect(props.onIntentJobError).toHaveBeenCalledWith(error);
    });

    it("WHEN prop callback changes between renders THEN the latest callback is used", () => {
      const SMClass = makeMockSMClass();
      const firstCallback = jest.fn();
      const secondCallback = jest.fn();
      const props = makeProps({ onExecutorStateChanged: firstCallback });
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      rerender({ p: { ...props, onExecutorStateChanged: secondCallback } });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({
          type: "connectingDeviceError",
          error: new Error("fail"),
        });
      });

      expect(secondCallback).toHaveBeenCalledWith(
        expect.objectContaining({ type: "connectingDeviceError" }),
      );
      expect(firstCallback).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: "connectingDeviceError" }),
      );
    });
  });

  describe("props -> SM actions", () => {
    it("WHEN requiredDeviceContext changes THEN sm.setRequiredContext is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      rerender({ p: { ...props, requiredDeviceContext: newContext } });

      expect(SMClass.lastInstance!.setRequiredContext).toHaveBeenCalledWith(newContext);
    });

    it("WHEN intent changes THEN sm.setIntent is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, intent: newIntent } });

      expect(SMClass.lastInstance!.setIntent).toHaveBeenCalledWith(newIntent);
    });

    it("WHEN both context and intent change THEN setRequiredContext is called before setIntent", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      const callOrder: string[] = [];
      SMClass.lastInstance!.setRequiredContext.mockImplementation(() => {
        callOrder.push("setRequiredContext");
      });
      SMClass.lastInstance!.setIntent.mockImplementation(() => {
        callOrder.push("setIntent");
      });

      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, requiredDeviceContext: newContext, intent: newIntent } });

      expect(callOrder).toEqual(["setRequiredContext", "setIntent"]);
    });

    it("WHEN neither context nor intent change THEN no SM dispatch is made", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      SMClass.lastInstance!.setRequiredContext.mockClear();
      SMClass.lastInstance!.setIntent.mockClear();

      rerender({ p: props });

      expect(SMClass.lastInstance!.setRequiredContext).not.toHaveBeenCalled();
      expect(SMClass.lastInstance!.setIntent).not.toHaveBeenCalled();
    });

    it("WHEN only intent changes THEN only sm.setIntent is called (not setRequiredContext)", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      SMClass.lastInstance!.setRequiredContext.mockClear();
      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, intent: newIntent } });

      expect(SMClass.lastInstance!.setIntent).toHaveBeenCalledWith(newIntent);
      expect(SMClass.lastInstance!.setRequiredContext).not.toHaveBeenCalled();
    });

    it("WHEN only context changes THEN only sm.setRequiredContext is called (not setIntent)", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      SMClass.lastInstance!.setIntent.mockClear();
      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      rerender({ p: { ...props, requiredDeviceContext: newContext } });

      expect(SMClass.lastInstance!.setRequiredContext).toHaveBeenCalledWith(newContext);
      expect(SMClass.lastInstance!.setIntent).not.toHaveBeenCalled();
    });

    it("WHEN enabled is false THEN changing context or intent does not dispatch to SM", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps({ enabled: false });
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      expect(SMClass).not.toHaveBeenCalled();

      const newContext: RequiredDeviceContext = { ...defaultRequiredContext, appName: "Bitcoin" };
      const newIntent = makeIntent(() => NEVER);
      rerender({ p: { ...props, requiredDeviceContext: newContext, intent: newIntent } });

      expect(SMClass).not.toHaveBeenCalled();
    });
  });

  describe("cancelIntentRequestId", () => {
    it("WHEN cancelIntentRequestId changes to a new value THEN sm.stopIntent is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      rerender({ p: { ...props, cancelIntentRequestId: "cancel-1" } });

      expect(SMClass.lastInstance!.stopIntent).toHaveBeenCalled();
    });

    it("WHEN cancelIntentRequestId stays the same THEN sm.stopIntent is NOT called again", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps({ cancelIntentRequestId: "cancel-1" });
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      SMClass.lastInstance!.stopIntent.mockClear();
      rerender({ p: { ...props, cancelIntentRequestId: "cancel-1" } });

      expect(SMClass.lastInstance!.stopIntent).not.toHaveBeenCalled();
    });

    it("WHEN cancelIntentRequestId is undefined from the start THEN sm.stopIntent is NOT called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps({ cancelIntentRequestId: undefined });
      renderHook(() => useDeviceIntentExecutor(props, { StateMachineClass: SMClass }));

      expect(SMClass.lastInstance!.stopIntent).not.toHaveBeenCalled();
    });

    it("WHEN cancelIntentRequestId changes from one value to a different value THEN sm.stopIntent is called again", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      rerender({ p: { ...props, cancelIntentRequestId: "cancel-1" } });
      expect(SMClass.lastInstance!.stopIntent).toHaveBeenCalledTimes(1);

      rerender({ p: { ...props, cancelIntentRequestId: "cancel-2" } });
      expect(SMClass.lastInstance!.stopIntent).toHaveBeenCalledTimes(2);
    });
  });

  describe("SM listener -> live jobState update during intentExecution", () => {
    it("WHEN SM emits onIntentJobStateChanged THEN the hook returns the updated jobState in intentExecution phase", () => {
      const SMClass = makeMockSMClass();
      const intent = makeIntent(() => NEVER);
      const props = makeProps({ intent });
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "executingIntent" });
      });

      expect(
        (result.current as Extract<HookState, { phase: "intentExecution" }>).jobState,
      ).toBeUndefined();

      act(() => {
        SMClass.lastListeners!.onIntentJobStateChanged(intent, "step-1");
      });

      const state = result.current as Extract<HookState, { phase: "intentExecution" }>;
      expect(state.phase).toBe("intentExecution");
      expect(state.jobState).toBe("step-1");
    });
  });

  describe("device disconnection monitoring", () => {
    it("WHEN the device session emits NOT_CONNECTED THEN sm.deviceDisconnected is called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });

      act(() => {
        const subject = (connectionResult as unknown as { _sessionStateSubject: Subject<unknown> })
          ._sessionStateSubject;
        subject.next({ deviceStatus: "not-connected" });
      });

      expect(SMClass.lastInstance!.deviceDisconnected).toHaveBeenCalled();
    });

    it("WHEN the device session emits a status other than NOT_CONNECTED THEN sm.deviceDisconnected is NOT called", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });

      act(() => {
        const subject = (connectionResult as unknown as { _sessionStateSubject: Subject<unknown> })
          ._sessionStateSubject;
        subject.next({ deviceStatus: "connected" });
      });

      expect(SMClass.lastInstance!.deviceDisconnected).not.toHaveBeenCalled();
    });

    it("WHEN connectionResult changes THEN the old subscription is cleaned up and a new one is created", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult1 = makeConnectionResult("session-1");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult1,
        );
      });
      expect(connectionResult1.dmk.getDeviceSessionState).toHaveBeenCalledWith({
        sessionId: "session-1",
      });

      act(() => {
        SMClass.lastListeners!.onExecutorStateChanged({ type: "connectingDevice" });
      });

      const connectionResult2 = makeConnectionResult("session-2");
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult2,
        );
      });
      expect(connectionResult2.dmk.getDeviceSessionState).toHaveBeenCalledWith({
        sessionId: "session-2",
      });

      SMClass.lastInstance!.deviceDisconnected.mockClear();
      act(() => {
        (
          connectionResult1 as unknown as { _sessionStateSubject: Subject<unknown> }
        )._sessionStateSubject.next({ deviceStatus: "not-connected" });
      });
      expect(SMClass.lastInstance!.deviceDisconnected).not.toHaveBeenCalled();

      act(() => {
        (
          connectionResult2 as unknown as { _sessionStateSubject: Subject<unknown> }
        )._sessionStateSubject.next({ deviceStatus: "not-connected" });
      });
      expect(SMClass.lastInstance!.deviceDisconnected).toHaveBeenCalled();
    });

    it("WHEN the hook unmounts with an active subscription THEN the subscription is cleaned up", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result, unmount } = renderHook(() =>
        useDeviceIntentExecutor(props, { StateMachineClass: SMClass }),
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });

      const smInstance = SMClass.lastInstance!;
      unmount();

      act(() => {
        (
          connectionResult as unknown as { _sessionStateSubject: Subject<unknown> }
        )._sessionStateSubject.next({ deviceStatus: "not-connected" });
      });

      expect(smInstance.deviceDisconnected).not.toHaveBeenCalled();
    });

    it("WHEN enabled goes false while a subscription is active THEN disconnect events are safe no-ops (smRef is null)", () => {
      const SMClass = makeMockSMClass();
      const props = makeProps();
      const { result, rerender } = renderHook(
        ({ p }: { p: TestProps }) => useDeviceIntentExecutor(p, { StateMachineClass: SMClass }),
        { initialProps: { p: props } },
      );

      const connectionResult = makeConnectionResult();
      act(() => {
        (result.current as Extract<HookState, { phase: "deviceConnection" }>).onConnected(
          connectionResult,
        );
      });

      const smInstance = SMClass.lastInstance!;
      smInstance.deviceDisconnected.mockClear();

      rerender({ p: { ...props, enabled: false } });

      act(() => {
        (
          connectionResult as unknown as { _sessionStateSubject: Subject<unknown> }
        )._sessionStateSubject.next({ deviceStatus: "not-connected" });
      });

      expect(smInstance.deviceDisconnected).not.toHaveBeenCalled();
    });
  });
});
