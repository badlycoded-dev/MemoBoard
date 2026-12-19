import { describe, expect, it } from "vitest";
import { TEXT_PICKER_TYPES, isAudio, isImg, isTextFile, isVideo, mimeOf } from "./utils";

describe("file types", () => {
  it("knows many more text files, also by well-known names without an extension", () => {
    for (const n of [
      "a.txt",
      "b.MD",
      "c.py",
      "d.kt",
      "e.toml",
      "f.srt",
      "g.tsv",
      "h.ipynb",
      "Dockerfile",
      "x.gradle",
    ])
      expect(isTextFile(n)).toBe(true);
    for (const n of ["a.png", "b.mp3", "c.pdf", "d.docx", "e.zip"]) expect(isTextFile(n)).toBe(false);
  });
  it("offers Android's application/* text types in the picker", () => {
    expect(TEXT_PICKER_TYPES).toContain("text/*");
    expect(TEXT_PICKER_TYPES).toContain("application/json");
  });
  it("recognises phone audio / video / image formats", () => {
    expect(isAudio("voice.opus") && isAudio("rec.amr") && isAudio("a.m4a")).toBe(true);
    expect(isVideo("clip.3gp") && isVideo("a.mp4")).toBe(true);
    expect(isImg("photo.heic")).toBe(true);
  });
  it("works out the MIME type from the name when the picker gives none", () => {
    expect(mimeOf("a.mp4")).toBe("video/mp4");
    expect(mimeOf("a.m4a")).toBe("audio/mp4");
    expect(mimeOf("notes.py")).toBe("text/plain");
    expect(mimeOf("a.xyz")).toBe("application/octet-stream");
  });
});
