import { ImageResponse } from "next/og";
import { getPersonProfile } from "@/lib/queries";

export const runtime = "nodejs";
export const alt = "Ficha de personaje bíblico en Toledot";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getPersonProfile(slug);
  const person = profile?.person;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #f7f2e8 0%, #efe3c8 55%, #dcc59a 100%)",
          color: "#241d14",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: "#95671c",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            T
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 26, fontWeight: 700 }}>Toledot</span>
            <span style={{ fontSize: 14, letterSpacing: 3, textTransform: "uppercase", color: "#6d6150" }}>
              Genealogías de la Biblia
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span style={{ fontSize: 20, letterSpacing: 4, textTransform: "uppercase", color: "#95671c" }}>
            {person ? (person.testament === "NT" ? "Nuevo Testamento" : "Antiguo Testamento") : "Personaje bíblico"}
          </span>
          <span style={{ fontSize: 92, fontWeight: 700, lineHeight: 1 }}>{person?.name ?? "Toledot"}</span>
          {person?.title && (
            <span style={{ fontSize: 30, color: "#6d6150" }}>{person.title}</span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 22, color: "#6d6150" }}>
          <span>
            {person
              ? person.ageAtDeath != null
                ? `${person.ageEstimated ? "≈ " : ""}${person.ageAtDeath} años · ${profile?.citations.length ?? 0} referencias bíblicas`
                : `${profile?.citations.length ?? 0} referencias bíblicas`
              : "Genealogías, edades, parentescos y citas"}
          </span>
          <span>toledot · genealogías bíblicas</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
