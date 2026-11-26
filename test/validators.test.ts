import { describe, expect, it } from "vitest";
import * as v from "../src/validators/index.js";

describe("PAN", () => {
  it("accepts valid PANs and normalizes", () => {
    expect(v.validatePAN(" abcpe1234f ")).toEqual({ valid: true, normalized: "ABCPE1234F" });
    expect(v.isValidPAN("AAACB1234C")).toBe(true);
  });
  it("rejects invalid PANs with messages", () => {
    expect(v.validatePAN("").error).toBe("PAN is required");
    expect(v.validatePAN(undefined).error).toBe("PAN is required");
    expect(v.validatePAN("ABCPE1234").error).toMatch(/10 characters/);
    expect(v.validatePAN("ABCXE1234F").error).toMatch(/Invalid PAN format/);
    expect(v.isValidPAN("1BCPE1234F")).toBe(false);
  });
  it("reads holder type", () => {
    expect(v.getPANHolderType("ABCPE1234F")).toBe("Individual");
    expect(v.getPANHolderType("AAACB1234C")).toBe("Company");
    expect(v.getPANHolderType("bad")).toBeNull();
  });
});

describe("GSTIN", () => {
  it("accepts valid GSTINs (checksum)", () => {
    expect(v.validateGSTIN("27aapfu0939f1zv")).toEqual({ valid: true, normalized: "27AAPFU0939F1ZV" });
    expect(v.isValidGSTIN("29AAGCB7383J1Z4")).toBe(true);
  });
  it("rejects bad input", () => {
    expect(v.validateGSTIN("").error).toBe("GSTIN is required");
    expect(v.validateGSTIN("27AAPFU0939F1Z").error).toMatch(/15 characters/);
    expect(v.validateGSTIN("27AAPFU0939F1AV").error).toMatch(/format/);
    expect(v.validateGSTIN("27AAPFU0939F1ZA").error).toBe("Invalid GSTIN checksum");
    expect(v.validateGSTIN("40AAPFU0939F1ZV").error).toMatch(/state code "40"/);
  });
  it("computes checksum and reads state/PAN", () => {
    expect(v.computeGSTINChecksum("27AAPFU0939F1Z")).toBe("V");
    expect(v.getGSTINState("27AAPFU0939F1ZV")).toBe("Maharashtra");
    expect(v.getPANFromGSTIN("27AAPFU0939F1ZV")).toBe("AAPFU0939F");
    const centre = `99AAPFU0939F1Z`;
    expect(v.getGSTINState(centre + v.computeGSTINChecksum(centre))).toBe("Centre Jurisdiction");
    expect(v.getGSTINState("x")).toBeNull();
    expect(v.getPANFromGSTIN("x")).toBeNull();
  });
});

describe("IFSC", () => {
  it("validates", () => {
    expect(v.validateIFSC("sbin0000300")).toEqual({ valid: true, normalized: "SBIN0000300" });
    expect(v.validateIFSC("SBIN1000300").error).toMatch(/Invalid IFSC/);
    expect(v.validateIFSC("SBIN").error).toMatch(/11 characters/);
    expect(v.validateIFSC(null).error).toBe("IFSC is required");
    expect(v.isValidIFSC("SBIN0000300")).toBe(true);
    expect(v.isValidIFSC("SBIN000030")).toBe(false);
    expect(v.getBankCode("HDFC0001234")).toBe("HDFC");
    expect(v.getBankCode("bad")).toBeNull();
  });
});

describe("Aadhaar", () => {
  it("implements Verhoeff (Wikipedia example 236 → 3)", () => {
    expect(v.verhoeffGenerate("236")).toBe(3);
    expect(v.verhoeffCheck("2363")).toBe(true);
    expect(v.verhoeffCheck("2364")).toBe(false);
    expect(v.verhoeffCheck("12a")).toBe(false);
  });
  it("validates", () => {
    expect(v.validateAadhaar("4991 1866 5246")).toEqual({ valid: true, normalized: "499118665246" });
    expect(v.isValidAadhaar("2341-2341-2346")).toBe(true);
    expect(v.validateAadhaar("").error).toMatch(/required/);
    expect(v.validateAadhaar("12345").error).toMatch(/12 digits/);
    expect(v.validateAadhaar("123412341234").error).toMatch(/cannot start with 0 or 1/);
    expect(v.validateAadhaar("499118665247").error).toMatch(/checksum/);
  });
  it("formats and masks", () => {
    expect(v.formatAadhaar("499118665246")).toBe("4991 1866 5246");
    expect(v.formatAadhaar("49911")).toBe("4991 1");
    expect(v.maskAadhaar("499118665246")).toBe("XXXX XXXX 5246");
    expect(v.maskAadhaar("499118665246", "•")).toBe("•••• •••• 5246");
    expect(v.maskAadhaar("12")).toBe("12");
  });
});

describe("VPA", () => {
  it("validates", () => {
    expect(v.validateVPA(" Name.Surname@OKHDFCBANK ")).toEqual({ valid: true, normalized: "name.surname@okhdfcbank" });
    expect(v.validateVPA("").error).toBe("UPI ID is required");
    expect(v.validateVPA("name").error).toMatch(/must contain @/);
    expect(v.isValidVPA("a@b")).toBe(false);
    expect(v.isValidVPA("ab@1bank")).toBe(false);
  });
});

describe("Mobile", () => {
  it.each([
    ["9876543210"],
    ["+91 98765 43210"],
    ["+91-98765-43210"],
    ["919876543210"],
    ["09876543210"],
    ["0091 9876543210"],
    ["(+91) 98765-43210"],
  ])("normalizes %s", (input) => {
    expect(v.normalizeMobile(input)).toBe("9876543210");
  });
  it("accepts numbers", () => {
    expect(v.isValidMobile(9876543210)).toBe(true);
  });
  it("rejects bad numbers", () => {
    expect(v.validateMobile("").error).toMatch(/required/);
    expect(v.validateMobile({}).error).toMatch(/required/);
    expect(v.validateMobile("98765abcde").error).toMatch(/digits only/);
    expect(v.validateMobile("98765").error).toMatch(/10 digits/);
    expect(v.validateMobile("5876543210").error).toMatch(/start with 6, 7, 8 or 9/);
    expect(v.normalizeMobile("123")).toBeNull();
  });
  it("formats", () => {
    expect(v.formatMobile("9876543210")).toBe("+91 98765 43210");
    expect(v.formatMobile("x")).toBeNull();
  });
});

describe("PIN code", () => {
  it("validates", () => {
    expect(v.validatePIN("380 001")).toEqual({ valid: true, normalized: "380001" });
    expect(v.isValidPIN(110001)).toBe(true);
    expect(v.validatePIN("").error).toMatch(/required/);
    expect(v.validatePIN(null).error).toMatch(/required/);
    expect(v.validatePIN("38000a").error).toMatch(/digits only/);
    expect(v.validatePIN("38000").error).toMatch(/6 digits/);
    expect(v.validatePIN("012345").error).toMatch(/cannot start with 0/);
  });
  it.each([
    ["110001", /^Delhi/],
    ["226001", /^Uttar Pradesh/],
    ["380001", /^Rajasthan, Gujarat/],
    ["400001", /^Maharashtra/],
    ["560001", /Karnataka/],
    ["600001", /^Tamil Nadu/],
    ["700001", /^West Bengal/],
    ["800001", /^Bihar/],
    ["900001", /^Army Postal Service$/],
  ])("region of %s", (pin, region) => {
    expect(v.getPINRegion(pin)).toMatch(region);
  });
  it("region of invalid PIN is null", () => {
    expect(v.getPINRegion("000000")).toBeNull();
  });
});

describe("TAN, Voter ID, Passport, UDYAM", () => {
  it("TAN", () => {
    expect(v.validateTAN("dela12345b")).toEqual({ valid: true, normalized: "DELA12345B" });
    expect(v.isValidTAN("DEL123456B")).toBe(false);
    expect(v.validateTAN("").error).toBe("TAN is required");
  });
  it("Voter ID", () => {
    expect(v.isValidVoterID("ABC 1234567")).toBe(true);
    expect(v.isValidVoterID("AB12345678")).toBe(false);
  });
  it("Passport", () => {
    expect(v.validatePassport("a1234567")).toEqual({ valid: true, normalized: "A1234567" });
    expect(v.isValidPassport("12345678")).toBe(false);
    expect(v.validatePassport("A123").error).toMatch(/8 characters/);
  });
  it("UDYAM", () => {
    expect(v.validateUDYAM("udyam-mh-01-0012345")).toEqual({ valid: true, normalized: "UDYAM-MH-01-0012345" });
    expect(v.isValidUDYAM("UDYAM-MH-1-0012345")).toBe(false);
    expect(v.validateUDYAM("").error).toMatch(/required/);
  });
});

describe("Vehicle number", () => {
  it("accepts standard and BH numbers", () => {
    expect(v.validateVehicleNumber("GJ 01 AB 1234")).toEqual({ valid: true, normalized: "GJ01AB1234" });
    expect(v.isValidVehicleNumber("mh-12-a-1234")).toBe(true);
    expect(v.isValidVehicleNumber("KA01ABC1234")).toBe(true);
    expect(v.isValidVehicleNumber("22BH1234AA")).toBe(true);
    expect(v.isValidVehicleNumber("22 BH 1234 A")).toBe(true);
    expect(v.isValidVehicleNumber("TG09AB1234")).toBe(true);
  });
  it("rejects bad numbers", () => {
    expect(v.validateVehicleNumber("").error).toMatch(/required/);
    expect(v.validateVehicleNumber("XX01AB1234").error).toMatch(/Unknown state code "XX"/);
    expect(v.validateVehicleNumber("GJ1AB1234").error).toMatch(/Invalid vehicle number/);
    expect(v.isValidVehicleNumber("22BH123AA")).toBe(false);
  });
  it("formats, types and resolves state", () => {
    expect(v.formatVehicleNumber("gj01ab1234")).toBe("GJ 01 AB 1234");
    expect(v.formatVehicleNumber("22bh1234aa")).toBe("22 BH 1234 AA");
    expect(v.formatVehicleNumber("GJ0")).toBe("GJ 0");
    expect(v.formatVehicleNumber("")).toBe("");
    expect(v.getVehicleNumberType("22BH1234AA")).toBe("bh");
    expect(v.getVehicleNumberType("GJ01AB1234")).toBe("standard");
    expect(v.getVehicleNumberType("bad")).toBeNull();
    expect(v.getVehicleState("GJ01AB1234")?.name).toBe("Gujarat");
    expect(v.getVehicleState("22BH1234AA")).toBeNull();
    expect(v.getVehicleState("bad")).toBeNull();
  });
});

describe("Driving licence", () => {
  it("validates", () => {
    expect(v.validateDrivingLicence("MH12 20110012345")).toEqual({ valid: true, normalized: "MH1220110012345" });
    expect(v.isValidDrivingLicence("mh-12-2011-0012345")).toBe(true);
    expect(v.validateDrivingLicence("").error).toMatch(/required/);
    expect(v.validateDrivingLicence("MH12").error).toMatch(/15 characters/);
    expect(v.validateDrivingLicence("MHAB20110012345").error).toMatch(/Invalid driving licence format/);
    expect(v.validateDrivingLicence("XX1220110012345").error).toMatch(/Unknown state code/);
    expect(v.validateDrivingLicence("MH1218000012345").error).toMatch(/year of issue/);
    expect(v.validateDrivingLicence("MH1299990012345").error).toMatch(/year of issue/);
  });
  it("parses", () => {
    const p = v.parseDrivingLicence("MH12 20110012345");
    expect(p).toMatchObject({ rto: "12", year: 2011, number: "0012345" });
    expect(p?.state.name).toBe("Maharashtra");
    expect(v.parseDrivingLicence("bad")).toBeNull();
  });
});

describe("CIN", () => {
  it("validates and parses", () => {
    expect(v.isValidCIN("U72200KA2010PTC052345")).toBe(true);
    expect(v.isValidCIN("X72200KA2010PTC052345")).toBe(false);
    expect(v.parseCIN("L17110MH1973PLC019786")).toEqual({
      listed: true,
      industryCode: "17110",
      state: "Maharashtra",
      stateCode: "MH",
      year: 1973,
      companyType: "PLC",
      companyTypeName: "Public Limited Company",
      registrationNumber: "019786",
    });
  });
  it("keeps unknown state/type codes raw", () => {
    const p = v.parseCIN("U72200ZZ2010XYZ052345");
    expect(p?.state).toBe("ZZ");
    expect(p?.companyTypeName).toBeNull();
    expect(v.parseCIN("bad")).toBeNull();
  });
});
