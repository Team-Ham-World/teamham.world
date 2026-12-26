import { describe, expect, it } from "vitest";

import {
  cutNameIntoScraps,
  measureName,
} from "@/components/member-page-v2/frame/name-measure";
import { MEMBER_NAME_STYLES } from "@/lib/members/v2/look";

describe("measureName", () => {
  it("measures a longer word wider", () => {
    const widths = ["Jo", "Maple", "Maximiliana", "Featherstonehaugh"].map(
      (name) => measureName(name, "plain").word,
    );
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(new Set(widths).size).toBe(widths.length);
  });

  it("knows the widest word and the evenest two lines", () => {
    const { word, lines } = measureName("Ada Lovelace", "plain");
    // The longer of the two words decides both: one goes on each line.
    expect(word).toBe(measureName("Lovelace", "plain").word);
    expect(lines).toBe(word);

    const long = measureName("the quick brown fox", "plain");
    expect(long.lines).toBeGreaterThan(long.word);
    expect(long.lines).toBeLessThan(measureName("thequickbrownfox", "plain").word);
  });

  it("lets a double name break after its hyphen", () => {
    expect(measureName("O'Connell-Featherstonehaugh", "plain").word).toBe(
      measureName("Featherstonehaugh", "plain").word,
    );
    // Broken there or not, no space is counted that nobody typed.
    const together = measureName("Al-Ba", "plain").lines;
    expect(together).toBeLessThan(measureName("Al Ba", "plain").lines + 0.3);
    expect(measureName("-", "plain").word).toBe(1);
  });

  it("gives capitals and scraps of paper the room they need", () => {
    expect(measureName("Marigold", "stamp").word).toBeGreaterThan(
      measureName("Marigold", "plain").word,
    );
    expect(measureName("Marigold", "cutout").word).toBeGreaterThan(
      measureName("Marigold", "stamp").word,
    );
  });

  it("does not count accents as letters", () => {
    expect(measureName("Zoë Ångström", "plain")).toEqual(
      measureName("Zoe Angstrom", "plain"),
    );
  });

  it("allows a full square for characters from a fallback face", () => {
    expect(measureName("山田太郎", "plain").word).toBeGreaterThanOrEqual(4);
    expect(measureName("🦊🦊", "plain").word).toBeGreaterThanOrEqual(2);
  });

  it("never answers with zero, whatever it is given", () => {
    for (const style of MEMBER_NAME_STYLES) {
      for (const name of ["", "   ", ".", "i"]) {
        const { word, lines } = measureName(name, style);
        expect(word).toBeGreaterThanOrEqual(1);
        expect(lines).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("cutNameIntoScraps", () => {
  it("cuts between letters and keeps accents and emoji whole", () => {
    expect(cutNameIntoScraps("Zoë Ray")).toEqual([
      ["Z", "o", "ë"],
      ["R", "a", "y"],
    ]);
    expect(cutNameIntoScraps("Zoe\u0308")).toEqual([["Z", "o", "e\u0308"]]);
    expect(cutNameIntoScraps("👩‍🚀!")).toEqual([["👩‍🚀", "!"]]);
  });

  it("starts a new piece after a hyphen, where a line may break", () => {
    expect(cutNameIntoScraps("Jo-Al")).toEqual([
      ["J", "o", "-"],
      ["A", "l"],
    ]);
    expect(cutNameIntoScraps("--Jo--")).toEqual([["-", "-", "J", "o", "-", "-"]]);
  });

  it("leaves joined scripts in whole words", () => {
    expect(cutNameIntoScraps("مريم علي")).toEqual([["مريم"], ["علي"]]);
    expect(cutNameIntoScraps("मीरा")).toEqual([["मीरा"]]);
  });
});
