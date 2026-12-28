import { describe, expect, it } from "vitest";

import {
  decodeBCD,
  decodeDateTimeTypeF,
  decodeDateTimeTypeI,
  decodeDateTypeG,
  decodeDateTypeTechem,
  decodeManufacturer,
  decodeNoYearDateType2Techem,
  decodeNoYearDateTypeTechem,
  decodeRecurringDateTypeG,
  encodeDateTypeG,
  getDeviceState,
  guessDeviceId,
} from "@/helper/helper";

describe("decodeBCD", () => {
  it.each([
    { data: [6], digits: 1, expected: 6 },
    { data: [0x13], digits: 2, expected: 13 },
    { data: [0x13, 0x02], digits: 3, expected: 213 },
    { data: [0x13, 0xa2], digits: 4, expected: -213 },
    { data: [0x13, 0xf2], digits: 4, expected: -213 },
  ])("Decode $expected", ({ data, digits, expected }) => {
    const input = Buffer.from(data);
    const result = decodeBCD(digits, input);
    expect(result).toBe(expected);
    expect(Buffer.from(data)).toEqual(input);
  });

  it("Decode 42 with offset", () => {
    const result = decodeBCD(2, Buffer.from("33114299", "hex"), 2);
    expect(result).toBe(42);
  });
});

describe("decodeManufacturer", () => {
  it.each([
    { data: 0x102e, expected: "DAN" },
    { data: 0x2dd8, expected: "KNX" },
    { data: 0x32a7, expected: "LUG" },
    { data: 0x0442, expected: "ABB" },
    { data: 0x1593, expected: "ELS" },
  ])("Decode $expected", ({ data, expected }) => {
    const result = decodeManufacturer(data);
    expect(result).toBe(expected);
  });
});

describe("getDeviceState", () => {
  it.each([
    { data: 0x00, expected: "No error" },
    { data: 0x01, expected: "Busy" },
    { data: 0x04, expected: "No error; low power" },
    { data: 0x06, expected: "Error; low power" },
    { data: 0x08, expected: "No error (permanent)" },
    { data: 0x0b, expected: "Alarm (permanent)" },
    { data: 0x0c, expected: "No error; low power (permanent)" },
    { data: 0x0d, expected: "Busy; low power (permanent)" },
    { data: 0x10, expected: "No error (temporary)" },
    { data: 0x12, expected: "Error (temporary)" },
    { data: 0x14, expected: "No error; low power (temporary)" },
    { data: 0x17, expected: "Alarm; low power (temporary)" },
    { data: 0x18, expected: "No error (permanent) (temporary)" },
    { data: 0xe0, expected: "No error; Manufacturer specific 0b11100000" },
  ])("Device state $expected", ({ data, expected }) => {
    const result = getDeviceState(data);
    expect(result).toBe(expected);
  });
});

describe("decodeDateTypeG", () => {
  it.each([
    { data: 0x1181, expected: "2012-01-01T00:00:00.000Z" },
    { data: 0x18b2, expected: "2013-08-18T00:00:00.000Z" },
    { data: 0x04fe, expected: "2007-04-30T00:00:00.000Z" },
    { data: 0x1c3f, expected: "2009-12-31T00:00:00.000Z" },
  ])("Date $expected", ({ data, expected }) => {
    const result = decodeDateTypeG(data);
    expect(result.toISOString()).toBe(expected);

    const roundTrip = encodeDateTypeG(result);
    expect(roundTrip).toEqual(data);
  });
});

describe("encodeDateTypeG", () => {
  it("Encodes a date before 2000 as unset", () => {
    const result = encodeDateTypeG(new Date("1999-11-30"));
    expect(result).toBe(0);
    expect(decodeDateTypeG(result).toISOString()).toBe(
      "1999-11-30T00:00:00.000Z"
    );
  });
});

describe("decodeRecurringDateTypeG", () => {
  it.each([
    { data: 0xfcff, expected: { year: null, month: 12, day: 31 } },
    { data: 0xf1e1, expected: { year: null, month: 1, day: 1 } },
    { data: 0xf2fd, expected: { year: null, month: 2, day: 29 } },
    { data: 0x3f41, expected: { year: 2026, month: null, day: 1 } },
    { data: 0x3640, expected: { year: 2026, month: 6, day: null } },
    { data: 0xffe1, expected: { year: null, month: null, day: 1 } },
    { data: 0xffe0, expected: { year: null, month: null, day: null } },
    // the value is read as a signed integer
    { data: 0xfcff - 0x10000, expected: { year: null, month: 12, day: 31 } },
  ])("Recurring date $data", ({ data, expected }) => {
    expect(decodeRecurringDateTypeG(data)).toEqual(expected);
  });

  it.each([
    { data: 0x3c7f, description: "a literal date" },
    { data: 0xffff, description: "all bits set" },
    { data: -1, description: "all bits set (signed)" },
    { data: 0x0000, description: "all bits zero" },
    { data: 0xf0e1, description: "month 0" },
    { data: 0xfde1, description: "month 13" },
  ])("Not recurring - $description", ({ data }) => {
    expect(decodeRecurringDateTypeG(data)).toBeUndefined();
  });
});

describe("decodeDateTimeTypeF", () => {
  it.each([
    { data: 0x151f3732, expected: "2008-05-31T23:50:00.000Z" },
    { data: 0x25342c03, expected: "2017-05-20T12:03:00.000Z" },
    { data: 0x2a243216, expected: "2017-10-04T18:22:00.000Z" },
    { data: 0x18d90619, expected: "2014-08-25T06:25:00.000Z" },
    { data: 0x28443428, expected: "2018-08-04T20:40:00.000Z" },
    { data: 0x7cff0c22, expected: "2063-12-31T12:34:00.000Z" },
    { data: 0x8c1f0c22, expected: "2064-12-31T12:34:00.000Z" },
    { data: 0xcc7f0c22, expected: "2099-12-31T12:34:00.000Z" },
  ])("Date $expected", ({ data, expected }) => {
    const result = decodeDateTimeTypeF(data);
    expect(result.toISOString()).toBe(expected);
  });
});

describe("decodeDateTimeTypeI", () => {
  it.each([
    { data: 0x123456123456, expected: "2026-04-22T18:52:22.000Z" },
    { data: 0x21ea4e1138, expected: "2023-01-10T14:17:56.000Z" },
    { data: 0x21e5893826, expected: "2023-01-05T09:56:38.000Z" },
    { data: 0x21e58a0026, expected: "2023-01-05T10:00:38.000Z" },
  ])("Date time $expected", ({ data, expected }) => {
    const result = decodeDateTimeTypeI(data);
    expect(result.toISOString()).toBe(expected);
  });
});

describe("decodeDateTypeTechem", () => {
  it.each([{ data: 0x259f, expected: "2018-12-31T00:00:00.000Z" }])(
    "Date $expected",
    ({ data, expected }) => {
      const result = decodeDateTypeTechem(data);
      expect(result.toISOString()).toBe(expected);
    }
  );
});

describe("decodeNoYearDateTypeTechem", () => {
  // 0x2d90 is the 25th of June - the year is taken from the last period date,
  // which is the annual due date the current date has to follow
  it.each([
    {
      lastPeriod: "2018-12-31",
      expected: "2019-06-25T00:00:00.000Z",
    },
    {
      lastPeriod: "2019-03-31",
      expected: "2019-06-25T00:00:00.000Z",
    },
    {
      // the due date is after the 25th of June, so the current date is the
      // one of the following year
      lastPeriod: "2019-06-30",
      expected: "2020-06-25T00:00:00.000Z",
    },
    {
      // the current date must be strictly after the due date
      lastPeriod: "2019-06-25",
      expected: "2020-06-25T00:00:00.000Z",
    },
  ])("Last period $lastPeriod -> $expected", ({ lastPeriod, expected }) => {
    const result = decodeNoYearDateTypeTechem(0x2d90, new Date(lastPeriod));
    expect(result.toISOString()).toBe(expected);
  });

  it.each([
    { lastPeriod: undefined, description: "without a last period date" },
    { lastPeriod: new Date(1999, 10, 30), description: "with an invalid one" },
  ])("Falls back to the current year $description", ({ lastPeriod }) => {
    const result = decodeNoYearDateTypeTechem(0x2d90, lastPeriod);
    expect(result.toISOString()).toBe(
      `${new Date().getFullYear()}-06-25T00:00:00.000Z`
    );
  });
});

describe("decodeNoYearDateType2Techem", () => {
  // 0x0a00 holds the day in bits 7 to 11, 0x60 the month in bits 3 to 6
  it("Uses the year after the last period date", () => {
    const result = decodeNoYearDateType2Techem(
      0x0a00,
      0x60,
      new Date("2019-12-31")
    );
    expect(result.toISOString()).toBe("2020-12-20T00:00:00.000Z");
  });

  it("Falls back to the current year without a last period date", () => {
    const result = decodeNoYearDateType2Techem(0x0a00, 0x60);
    expect(result.toISOString()).toBe(
      `${new Date().getFullYear()}-12-20T00:00:00.000Z`
    );
  });
});

describe("guessDeviceId", () => {
  it.each([
    {
      data: "1234",
      expected: "ERR-XXXXXXXX",
      offset: 0,
    },
    {
      data: "434493157856341233038C2075900F002C25B30A000021924D4F2F",
      expected: "ELS-12345678",
      offset: 0,
    },
    {
      data: "12345678434493157856341233038C2075900F002C25B30A000021924D4F2F",
      expected: "ELS-12345678",
      offset: 4,
    },
  ])("Device ID $expected", ({ data, expected, offset }) => {
    const buf = Buffer.from(data, "hex");
    const id = guessDeviceId(buf, offset);
    expect(id).toBe(expected);
  });
});
