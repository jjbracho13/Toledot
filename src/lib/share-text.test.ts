import { describe, expect, it } from "vitest";
import { formatPassageText, formatVerseList, passageHasRedLetter, whatsappShareUrl } from "./share-text";

describe("textos para copiar y compartir", () => {
  it("formatea un versículo con referencia, versión y comillas", () => {
    expect(
      formatPassageText({
        bookName: "Juan",
        chapter: 14,
        verses: [
          {
            verse: 6,
            text: "Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.",
          },
        ],
      }),
    ).toBe(
      "Juan 14:6 (RVR1960)\n\n«Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.»",
    );
  });

  it("numera varios versículos y comprime referencias discontinuas", () => {
    expect(formatVerseList([5, 1, 2, 3, 3, 9])).toBe("1-3,5,9");
    expect(
      formatPassageText({
        bookName: "Salmos",
        chapter: 23,
        verses: [
          { verse: 1, text: "Jehová es mi pastor; nada me faltará." },
          { verse: 2, text: "En lugares de delicados pastos me hará descansar." },
        ],
      }),
    ).toBe(
      "Salmos 23:1-2 (RVR1960)\n\n1. Jehová es mi pastor; nada me faltará.\n2. En lugares de delicados pastos me hará descansar.",
    );
  });

  it("detecta si un pasaje tiene palabras de Jesús para compartirlas en rojo", () => {
    expect(
      passageHasRedLetter({
        bookName: "Juan",
        chapter: 14,
        verses: [{ verse: 6, text: "Jesús le dijo: Yo soy el camino.", red: [[14, 44]] }],
      }),
    ).toBe(true);
    expect(
      passageHasRedLetter({
        bookName: "Génesis",
        chapter: 1,
        verses: [{ verse: 1, text: "En el principio creó Dios los cielos y la tierra." }],
      }),
    ).toBe(false);
  });

  it("construye un enlace de WhatsApp con el texto codificado", () => {
    const url = whatsappShareUrl("Juan 14:6 (RVR1960)\n\n«Yo soy el camino»");
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(
      "Juan 14:6 (RVR1960)\n\n«Yo soy el camino»",
    );
  });
});
