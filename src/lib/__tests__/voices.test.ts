import { describe, expect, it } from "vitest";
import { germanVoices } from "../voices";

const v = (name: string, voiceURI: string, lang = "de-DE") => ({ name, voiceURI, lang });

describe("germanVoices", () => {
  it("robotik sesleri eler, en doğalını öne alır", () => {
    const list = germanVoices([
      v("Eddy", "com.apple.eloquence.de-DE.Eddy"),
      v("Anna", "com.apple.voice.compact.de-DE.Anna"),
      v("Grandma (Almanca (Almanya))", "Grandma"),
      v("Petra (Premium)", "com.apple.voice.premium.de-DE.Petra"),
      v("Anna (Gelişmiş)", "com.apple.voice.enhanced.de-DE.Anna"),
      v("Samantha", "com.apple.voice.compact.en-US.Samantha", "en-US"),
    ]);
    expect(list.map((x) => x.name)).toEqual(["Petra (Premium)", "Anna (Gelişmiş)", "Anna"]);
  });
});
