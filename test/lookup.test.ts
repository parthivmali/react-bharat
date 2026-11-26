import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createIFSCLookup,
  createLookup,
  createPINLookup,
  fetchJSON,
  LookupError,
  useIFSCLookup,
  usePINLookup,
  type PINLookupResult,
} from "../src/lookup/index.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const INDIA_POST_OK = [
  {
    Status: "Success",
    PostOffice: [
      { Name: "Navrangpura", District: "Ahmedabad", State: "Gujarat" },
      { Name: "Gujarat University", District: "Ahmedabad", State: "Gujarat" },
    ],
  },
];

const RAZORPAY_OK = {
  IFSC: "SBIN0000300",
  BANK: "State Bank of India",
  BRANCH: "Mumbai Main",
  ADDRESS: "Fort, Mumbai",
  CITY: "Mumbai",
  STATE: "Maharashtra",
  UPI: true,
  NEFT: true,
  RTGS: true,
  IMPS: false,
};

afterEach(() => {
  vi.useRealTimers();
});

describe("fetchJSON", () => {
  it("throws when fetch is missing", async () => {
    vi.stubGlobal("fetch", undefined);
    await expect(fetchJSON("x", new AbortController().signal)).rejects.toThrow(/fetch is not available/);
  });
  it("returns null on 404 and throws on other errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({}, 404)).mockResolvedValueOnce(jsonResponse({}, 500)));
    const signal = new AbortController().signal;
    await expect(fetchJSON("x", signal)).resolves.toBeNull();
    await expect(fetchJSON("x", signal)).rejects.toMatchObject({ name: "LookupError", status: 500 });
  });
});

describe("createPINLookup (default India Post fetcher)", () => {
  it("maps the response and caches it", async () => {
    const fetchMock = vi.fn((_url: string) => Promise.resolve(jsonResponse(INDIA_POST_OK)));
    vi.stubGlobal("fetch", fetchMock);
    const lookup = createPINLookup();
    const expected: PINLookupResult = {
      pin: "380009",
      district: "Ahmedabad",
      state: "Gujarat",
      offices: ["Navrangpura", "Gujarat University"],
    };
    await expect(lookup("380 009")).resolves.toEqual(expected);
    await expect(lookup("380009")).resolves.toEqual(expected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]![0]).toBe("https://api.postalpincode.in/pincode/380009");
    lookup.clear();
    await lookup("380009");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("returns null for unknown PINs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(jsonResponse([{ Status: "Error", PostOffice: null }])).mockResolvedValueOnce(jsonResponse({})),
    );
    const lookup = createPINLookup();
    await expect(lookup("999999")).resolves.toBeNull();
    await expect(lookup("999998")).resolves.toBeNull();
  });
  it("fills missing fields with empty strings", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse([{ Status: "Success", PostOffice: [{}] }])));
    await expect(createPINLookup()("110001")).resolves.toEqual({ pin: "110001", district: "", state: "", offices: [] });
  });
  it("rejects invalid PINs without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(createPINLookup()("12")).rejects.toBeInstanceOf(LookupError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("createIFSCLookup (default Razorpay fetcher)", () => {
  it("maps the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(RAZORPAY_OK));
    vi.stubGlobal("fetch", fetchMock);
    await expect(createIFSCLookup()("sbin0000300")).resolves.toEqual({
      ifsc: "SBIN0000300",
      bank: "State Bank of India",
      branch: "Mumbai Main",
      address: "Fort, Mumbai",
      city: "Mumbai",
      state: "Maharashtra",
      upi: true,
      neft: true,
      rtgs: true,
      imps: false,
    });
    expect(fetchMock.mock.calls[0]![0]).toBe("https://ifsc.razorpay.com/SBIN0000300");
  });
  it("returns null on 404 and fills missing fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("Not Found", { status: 404 })).mockResolvedValueOnce(jsonResponse({ BANK: "X" })),
    );
    const lookup = createIFSCLookup();
    await expect(lookup("HDFC0000001")).resolves.toBeNull();
    await expect(lookup("HDFC0000002")).resolves.toMatchObject({ ifsc: "HDFC0000002", bank: "X", branch: "", upi: false });
  });
});

describe("createLookup behaviour", () => {
  it("uses a custom fetcher", async () => {
    const fetcher = vi.fn().mockResolvedValue({ pin: "110001", district: "D", state: "S", offices: [] });
    const lookup = createPINLookup({ fetcher });
    await expect(lookup("110001")).resolves.toMatchObject({ district: "D" });
    expect(fetcher).toHaveBeenCalledWith("110001", expect.any(AbortSignal));
  });
  it("can disable the cache and evicts the oldest entry", async () => {
    const fetcher = vi.fn().mockImplementation((k: string) => Promise.resolve(k));
    const noCache = createLookup((k) => k, fetcher, { cacheSize: 0 });
    await noCache("a");
    await noCache("a");
    expect(fetcher).toHaveBeenCalledTimes(2);
    fetcher.mockClear();
    const small = createLookup((k) => k, fetcher, { cacheSize: 1 });
    await small("a");
    await small("b");
    await small("a");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("times out", async () => {
    vi.useFakeTimers();
    const fetcher = (_k: string, signal: AbortSignal) =>
      new Promise<string>((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted"))));
    const lookup = createLookup((k) => k, fetcher, { timeout: 50 });
    const p = lookup("a");
    const assertion = expect(p).rejects.toThrow(/timed out after 50 ms/);
    await vi.advanceTimersByTimeAsync(60);
    await assertion;
  });
  it("aborts via the caller's signal", async () => {
    const fetcher = (_k: string, signal: AbortSignal) =>
      new Promise<string>((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("x"))));
    const lookup = createLookup((k) => k, fetcher);
    const controller = new AbortController();
    const p = lookup("a", { signal: controller.signal });
    controller.abort();
    await expect(p).rejects.toMatchObject({ name: "AbortError" });
    await expect(lookup("a", { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
  });
  it("uses an Error abort reason as-is, and ignores results that arrive after abort", async () => {
    const reason = new Error("custom reason");
    const controller = new AbortController();
    const lookup = createLookup((k) => k, () => {
      controller.abort(reason);
      return Promise.resolve("late");
    });
    await expect(lookup("a", { signal: controller.signal })).rejects.toBe(reason);
  });
  it("passes fetcher errors through", async () => {
    const lookup = createLookup((k) => k, () => Promise.reject(new Error("boom")));
    await expect(lookup("a")).rejects.toThrow("boom");
  });
});

describe("hooks", () => {
  it("usePINLookup does nothing until the PIN is valid", async () => {
    const fetcher = vi.fn().mockResolvedValue({ pin: "380009", district: "Ahmedabad", state: "Gujarat", offices: [] });
    const lookup = createPINLookup({ fetcher });
    const { result, rerender } = renderHook(({ pin }) => usePINLookup(pin, { lookup }), { initialProps: { pin: "3800" } });
    expect(result.current).toEqual({ data: null, loading: false, error: null });
    expect(fetcher).not.toHaveBeenCalled();
    rerender({ pin: "380009" });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data?.district).toBe("Ahmedabad"));
    expect(result.current.loading).toBe(false);
    rerender({ pin: "" });
    expect(result.current).toEqual({ data: null, loading: false, error: null });
  });
  it("usePINLookup reports errors", async () => {
    const lookup = createPINLookup({ fetcher: () => Promise.reject(new Error("down")) });
    const { result } = renderHook(() => usePINLookup("110001", { lookup }));
    await waitFor(() => expect(result.current.error?.message).toBe("down"));
  });
  it("wraps non-Error rejections", async () => {
    const lookup = createPINLookup({ fetcher: () => Promise.reject("plain") });
    const { result } = renderHook(() => usePINLookup("110001", { lookup }));
    await waitFor(() => expect(result.current.error?.message).toBe("plain"));
  });
  it("aborts the previous request when the key changes", async () => {
    const signals: AbortSignal[] = [];
    const lookup = createPINLookup({
      fetcher: (pin, signal) => {
        signals.push(signal);
        return new Promise((resolve) => setTimeout(() => resolve({ pin, district: pin, state: "", offices: [] }), 10));
      },
    });
    const { result, rerender } = renderHook(({ pin }) => usePINLookup(pin, { lookup }), { initialProps: { pin: "110001" } });
    rerender({ pin: "110002" });
    expect(signals[0]!.aborted).toBe(true);
    await waitFor(() => expect(result.current.data?.district).toBe("110002"));
  });
  it("useIFSCLookup uses the default Razorpay lookup", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(RAZORPAY_OK)));
    const { result } = renderHook(() => useIFSCLookup("SBIN0000300"));
    await waitFor(() => expect(result.current.data?.bank).toBe("State Bank of India"));
  });
  it("usePINLookup uses the default India Post lookup", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(INDIA_POST_OK)));
    const { result, unmount } = renderHook(() => usePINLookup("380009"));
    await waitFor(() => expect(result.current.data?.state).toBe("Gujarat"));
    act(() => unmount());
  });
});
