import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AadhaarInput,
  GSTINInput,
  IFSCInput,
  MobileInput,
  OTPInput,
  PANInput,
  PINCodeInput,
  StateSelect,
  UPIInput,
  VehicleNumberInput,
  sanitizeMobileInput,
} from "../src/inputs/index.js";

describe("ID inputs", () => {
  it("PANInput uppercases, strips and reports validity", async () => {
    const onChange = vi.fn();
    render(<PANInput aria-label="PAN" onChange={onChange} />);
    const input = screen.getByLabelText<HTMLInputElement>("PAN");
    await userEvent.type(input, "abcpe-1234f9");
    expect(input.value).toBe("ABCPE1234F");
    expect(onChange).toHaveBeenLastCalledWith("ABCPE1234F", { valid: true, normalized: "ABCPE1234F" }, expect.anything());
    expect(input.getAttribute("data-valid")).toBe("true");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("autocapitalize")).toBe("characters");
  });

  it("sets aria-invalid only once complete and invalid", async () => {
    render(<GSTINInput aria-label="GSTIN" />);
    const input = screen.getByLabelText<HTMLInputElement>("GSTIN");
    await userEvent.type(input, "27AAPFU0939F1Z");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    await userEvent.type(input, "A");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("AadhaarInput formats while typing and keeps the caret", async () => {
    const onChange = vi.fn();
    render(<AadhaarInput aria-label="Aadhaar" onChange={onChange} />);
    const input = screen.getByLabelText<HTMLInputElement>("Aadhaar");
    await userEvent.type(input, "499118665246");
    expect(input.value).toBe("4991 1866 5246");
    expect(input.selectionStart).toBe(14);
    expect(onChange.mock.lastCall?.[0]).toBe("499118665246");
    expect(input.inputMode).toBe("numeric");
  });

  it("supports controlled and uncontrolled values and forwards refs", () => {
    const ref = createRef<HTMLInputElement>();
    const { rerender } = render(<IFSCInput aria-label="IFSC" ref={ref} value="sbin0000300" readOnly />);
    expect(ref.current?.value).toBe("SBIN0000300");
    rerender(<IFSCInput aria-label="IFSC" ref={ref} value="hdfc0000001" readOnly />);
    expect(ref.current?.value).toBe("HDFC0000001");
    render(<UPIInput aria-label="UPI" defaultValue="Me@YBL" />);
    expect(screen.getByLabelText<HTMLInputElement>("UPI").value).toBe("me@ybl");
  });

  it("controlled input ignores typing when the parent does not update", () => {
    render(<PANInput aria-label="PAN" value="ABC" onChange={() => {}} />);
    const input = screen.getByLabelText<HTMLInputElement>("PAN");
    fireEvent.change(input, { target: { value: "ABCD" } });
    expect(input.value).toBe("ABC");
  });

  it("VehicleNumberInput formats standard and BH numbers", async () => {
    render(<VehicleNumberInput aria-label="Vehicle" />);
    const input = screen.getByLabelText<HTMLInputElement>("Vehicle");
    await userEvent.type(input, "gj01ab1234");
    expect(input.value).toBe("GJ 01 AB 1234");
    await userEvent.clear(input);
    await userEvent.type(input, "22bh1234aa");
    expect(input.value).toBe("22 BH 1234 AA");
  });
});

describe("MobileInput", () => {
  it("shows a +91 prefix, formats and emits the 10-digit value", async () => {
    const onChange = vi.fn();
    render(<MobileInput aria-label="Mobile" onChange={onChange} aria-describedby="hint" />);
    const input = screen.getByLabelText<HTMLInputElement>("Mobile");
    expect(screen.getByText("+91")).toBeTruthy();
    expect(input.getAttribute("aria-describedby")).toMatch(/prefix hint$/);
    expect(input.type).toBe("tel");
    expect(input.inputMode).toBe("tel");
    expect(input.autocomplete).toBe("tel-national");
    await userEvent.type(input, "9876543210");
    expect(input.value).toBe("98765 43210");
    expect(onChange.mock.lastCall?.[0]).toBe("9876543210");
    expect(onChange.mock.lastCall?.[1].valid).toBe(true);
  });

  it("handles pasted numbers with country code", async () => {
    render(<MobileInput aria-label="Mobile" />);
    const input = screen.getByLabelText<HTMLInputElement>("Mobile");
    input.focus();
    await userEvent.paste("+91 98765-43210");
    expect(input.value).toBe("98765 43210");
  });

  it("prefix can be customised or hidden", () => {
    const { rerender, container } = render(<MobileInput aria-label="Mobile" prefix="IN +91" prefixProps={{ className: "p" }} />);
    expect(container.querySelector(".p")?.textContent).toBe("IN +91");
    rerender(<MobileInput aria-label="Mobile" prefix={false} />);
    expect(container.querySelector("[data-bharat-prefix]")).toBeNull();
    expect(screen.getByLabelText("Mobile").getAttribute("aria-describedby")).toBeNull();
  });

  it("sanitizes typed and pasted forms", () => {
    expect(sanitizeMobileInput("+91")).toBe("");
    expect(sanitizeMobileInput("919876543210")).toBe("9876543210");
    expect(sanitizeMobileInput("09876543210")).toBe("9876543210");
    expect(sanitizeMobileInput("98765432101")).toBe("9876543210");
  });
});

describe("PINCodeInput", () => {
  it("accepts 6 digits and calls lookup once valid", async () => {
    const lookup = vi.fn().mockResolvedValue({ district: "Ahmedabad" });
    const onLookup = vi.fn();
    const onChange = vi.fn();
    render(<PINCodeInput aria-label="PIN" lookup={lookup} onLookup={onLookup} onChange={onChange} />);
    const input = screen.getByLabelText<HTMLInputElement>("PIN");
    expect(input.autocomplete).toBe("postal-code");
    await userEvent.type(input, "38a00099");
    expect(input.value).toBe("380009");
    expect(onChange.mock.lastCall?.[0]).toBe("380009");
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledWith("380009", { signal: expect.any(AbortSignal) });
    await waitFor(() => expect(onLookup).toHaveBeenCalledWith({ district: "Ahmedabad" }));
  });

  it("reports lookup errors and works controlled", async () => {
    const onLookupError = vi.fn();
    const lookup = vi.fn().mockRejectedValue(new Error("down"));
    function Controlled() {
      const [pin, setPin] = useState("11000");
      return <PINCodeInput aria-label="PIN" value={pin} onChange={setPin} lookup={lookup} onLookupError={onLookupError} />;
    }
    render(<Controlled />);
    await userEvent.type(screen.getByLabelText("PIN"), "1");
    await waitFor(() => expect(onLookupError).toHaveBeenCalled());
  });

  it("does not call onLookup after the PIN changes", async () => {
    let resolve: (v: string) => void = () => {};
    const lookup = vi.fn(() => new Promise<string>((r) => (resolve = r)));
    const onLookup = vi.fn();
    render(<PINCodeInput aria-label="PIN" defaultValue="110001" lookup={lookup} onLookup={onLookup} />);
    await userEvent.type(screen.getByLabelText("PIN"), "{backspace}");
    resolve("late");
    await Promise.resolve();
    expect(onLookup).not.toHaveBeenCalled();
  });

  it("works without a lookup", async () => {
    render(<PINCodeInput aria-label="PIN" />);
    await userEvent.type(screen.getByLabelText("PIN"), "110001");
    expect(screen.getByLabelText<HTMLInputElement>("PIN").value).toBe("110001");
  });
});

describe("OTPInput", () => {
  const boxes = () => screen.getAllByRole("textbox") as HTMLInputElement[];

  it("renders labelled boxes with one-time-code autocomplete", () => {
    render(<OTPInput length={4} />);
    expect(screen.getByRole("group", { name: "One-time code" })).toBeTruthy();
    expect(boxes()).toHaveLength(4);
    expect(boxes()[0]!.autocomplete).toBe("one-time-code");
    expect(boxes()[0]!.getAttribute("aria-label")).toBe("Digit 1 of 4");
    expect(boxes()[1]!.autocomplete).toBe("off");
  });

  it("auto-advances and fires onComplete", async () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<OTPInput onChange={onChange} onComplete={onComplete} />);
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard("12a3456");
    expect(boxes().map((b) => b.value).join("")).toBe("123456");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith("123456");
    expect(onChange).toHaveBeenLastCalledWith("123456");
  });

  it("backspace on an empty box moves to and clears the previous one", async () => {
    render(<OTPInput length={4} />);
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard("12");
    expect(document.activeElement).toBe(boxes()[2]);
    await userEvent.keyboard("{Backspace}");
    expect(document.activeElement).toBe(boxes()[1]);
    expect(boxes()[1]!.value).toBe("");
    await userEvent.keyboard("{Backspace}");
    expect(boxes()[0]!.value).toBe("");
  });

  it("pasting the full code fills every box", async () => {
    const onComplete = vi.fn();
    render(<OTPInput onComplete={onComplete} />);
    await userEvent.click(boxes()[0]!);
    await userEvent.paste("123-456");
    expect(boxes().map((b) => b.value)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(onComplete).toHaveBeenCalledWith("123456");
    expect(document.activeElement).toBe(boxes()[5]);
  });

  it("handles SMS autofill of the whole code into one box", () => {
    render(<OTPInput length={4} />);
    fireEvent.change(boxes()[0]!, { target: { value: "9876" } });
    expect(boxes().map((b) => b.value).join("")).toBe("9876");
  });

  it("replaces a digit typed into a filled box", () => {
    render(<OTPInput length={4} defaultValue="1234" />);
    fireEvent.change(boxes()[1]!, { target: { value: "27" } });
    expect(boxes()[1]!.value).toBe("7");
    fireEvent.change(boxes()[2]!, { target: { value: "83" } });
    expect(boxes()[2]!.value).toBe("8");
    fireEvent.change(boxes()[3]!, { target: { value: "" } });
    expect(boxes().map((b) => b.value).join("")).toBe("178");
  });

  it("supports arrow keys, Home and End, and focus snaps to the first empty box", async () => {
    render(<OTPInput length={4} defaultValue="12" />);
    await userEvent.click(boxes()[3]!);
    expect(document.activeElement).toBe(boxes()[2]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(boxes()[1]);
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(boxes()[2]);
    await userEvent.keyboard("{Home}");
    expect(document.activeElement).toBe(boxes()[0]);
    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(boxes()[2]);
    await userEvent.keyboard("{Backspace}");
    expect(boxes().map((b) => b.value).join("")).toBe("1");
  });

  it("alphanumeric, masked, controlled, named and ref to first box", () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <OTPInput
        ref={ref}
        length={3}
        type="alphanumeric"
        mask
        name="otp"
        value="a1b"
        onChange={() => {}}
        inputProps={(i) => ({ className: `box-${i}` })}
      />,
    );
    const inputs = container.querySelectorAll<HTMLInputElement>("input[type=password]");
    expect([...inputs].map((i) => i.value)).toEqual(["A", "1", "B"]);
    expect(inputs[0]!.getAttribute("aria-label")).toBe("Character 1 of 3");
    expect(ref.current).toBe(inputs[0]);
    expect(container.querySelector<HTMLInputElement>("input[name=otp]")?.value).toBe("A1B");
    expect(container.querySelector(".box-2")).toBe(inputs[2]);
  });

  it("ignores pastes without usable characters and repeated values", async () => {
    const onChange = vi.fn();
    render(<OTPInput length={4} onChange={onChange} inputProps={{ className: "b" }} />);
    await userEvent.click(boxes()[0]!);
    await userEvent.paste("abc");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(boxes()[0]!, { target: { value: "" } });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("StateSelect", () => {
  it("lists all states/UTs with a placeholder", () => {
    render(<StateSelect aria-label="State" />);
    const select = screen.getByLabelText<HTMLSelectElement>("State");
    expect(select.options).toHaveLength(37);
    expect(select.options[0]!.textContent).toBe("Select state");
    expect(select.getAttribute("autocomplete")).toBe("address-level1");
  });

  it("supports valueType and reports the state object", async () => {
    const onChange = vi.fn();
    render(<StateSelect aria-label="State" valueType="gstCode" onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText("State"), "Gujarat");
    expect(onChange.mock.lastCall?.[0]).toBe("24");
    expect(onChange.mock.lastCall?.[1].code).toBe("GJ");
    await userEvent.selectOptions(screen.getByLabelText("State"), "Select state");
    expect(onChange.mock.lastCall?.[1]).toBeNull();
  });

  it("filters states/UTs and can omit the placeholder", () => {
    const { rerender } = render(<StateSelect aria-label="State" include="uts" placeholder={false} valueType="code" />);
    const select = screen.getByLabelText<HTMLSelectElement>("State");
    expect(select.options).toHaveLength(8);
    expect(select.options[0]!.value).toBe("AN");
    rerender(<StateSelect aria-label="State" include="states" />);
    expect(screen.getByLabelText<HTMLSelectElement>("State").options).toHaveLength(29);
  });
});
