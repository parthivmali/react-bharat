// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as root from "../src/index.js";
import { usePINLookup, useIFSCLookup } from "../src/lookup/index.js";

describe("server rendering (no DOM)", () => {
  it("runs without window or document", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it.each([
    ["PANInput", <root.PANInput key="a" defaultValue="abcpe1234f" />, 'value="ABCPE1234F"'],
    ["GSTINInput", <root.GSTINInput key="a" />, "<input"],
    ["IFSCInput", <root.IFSCInput key="a" />, "<input"],
    ["AadhaarInput", <root.AadhaarInput key="a" defaultValue="499118665246" />, 'value="4991 1866 5246"'],
    ["UPIInput", <root.UPIInput key="a" />, "<input"],
    ["VehicleNumberInput", <root.VehicleNumberInput key="a" defaultValue="gj01ab1234" />, 'value="GJ 01 AB 1234"'],
    ["MobileInput", <root.MobileInput key="a" defaultValue="9876543210" />, "+91"],
    ["PINCodeInput", <root.PINCodeInput key="a" lookup={() => Promise.resolve(null)} />, "<input"],
    ["OTPInput", <root.OTPInput key="a" length={4} />, 'role="group"'],
    ["StateSelect", <root.StateSelect key="a" />, "Gujarat"],
  ])("renders %s to a string", (_name, element, expected) => {
    expect(renderToString(element)).toContain(expected);
  });

  it("renders the lookup hooks without making requests", () => {
    function Lookups() {
      const pin = usePINLookup("380009");
      const ifsc = useIFSCLookup("SBIN0000300");
      return <span>{String(pin.loading || ifsc.loading)}</span>;
    }
    expect(renderToString(<Lookups />)).toBe("<span>false</span>");
  });
});

describe("module boundaries", () => {
  const pureDirs = ["validators", "format", "tax", "upi", "data", "zod"];
  const pureLookupFiles = ["core.ts", "pin.ts", "ifsc.ts", "keys.ts"];

  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : [p];
    });
  }

  it("pure modules never import React and have no 'use client'", () => {
    const pure = [
      ...pureDirs.flatMap((d) => files(join("src", d))),
      ...pureLookupFiles.map((f) => join("src", "lookup", f)),
    ];
    for (const f of pure) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/from\s+["']react/);
      expect(src, f).not.toMatch(/use client/);
    }
  });

  it("every component/hook file starts with 'use client'", () => {
    const client = [...files(join("src", "inputs")).filter((f) => f.endsWith(".tsx")), join("src", "lookup", "hooks.ts")];
    for (const f of client) expect(readFileSync(f, "utf8").startsWith('"use client";'), f).toBe(true);
  });
});
