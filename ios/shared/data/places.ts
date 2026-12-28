import { c, type Citation } from "./types";

export type PlaceRegion =
  | "Mesopotamia"
  | "Canaán y Levante"
  | "Egipto"
  | "Desierto y Sinaí"
  | "Asia Menor y Grecia"
  | "Italia";

export type Place = {
  id: string;
  name: string;
  altNames?: string[];
  modernName?: string;
  region: PlaceRegion;
  /** Coordenadas aproximadas (longitud, latitud) */
  lon: number;
  lat: number;
  description: string;
  citations: Citation[];
  /** Personajes vinculados de forma directa con el lugar */
  people: string[];
};

/**
 * Lugares bíblicos georreferenciados. Las coordenadas son aproximadas y
 * sirven para un mapa esquemático; no sustituyen un atlas histórico.
 */
export const places: Place[] = [
  {
    id: "eden",
    name: "Edén",
    altNames: ["Jardín del Edén"],
    region: "Mesopotamia",
    lon: 47.0,
    lat: 31.0,
    description:
      "Jardín plantado por Dios «al oriente», regado por un río que se dividía en cuatro brazos: Pisón, Gihón, Hidekel (Tigris) y Éufrates. Allí fueron puestos Adán y Eva y allí ocurrió la caída. Su ubicación exacta es desconocida.",
    citations: [c("Génesis", 2, 8, 14), c("Génesis", 3, 22, 24)],
    people: ["adam", "eva"],
  },
  {
    id: "babel",
    name: "Babel",
    altNames: ["Torre de Babel", "Sinar"],
    region: "Mesopotamia",
    lon: 44.0,
    lat: 31.8,
    description:
      "Llanura de Sinar donde los descendientes de Noé quisieron edificar una ciudad y una torre que llegara al cielo. Dios confundió su lengua y los dispersó sobre la faz de la tierra; por eso la ciudad se llamó Babel.",
    citations: [c("Génesis", 10, 8, 10), c("Génesis", 11, 1, 9)],
    people: ["nimrod"],
  },
  {
    id: "ur",
    name: "Ur de los caldeos",
    modernName: "Tell el-Muqayyar, Irak",
    region: "Mesopotamia",
    lon: 46.1,
    lat: 30.96,
    description:
      "Ciudad sumeria junto al Éufrates, patria de Taré y de Abram. Desde aquí salió la familia de Abraham hacia Harán, camino de Canaán. Esteban recuerda que Dios se le apareció «en Mesopotamia, antes que morase en Harán».",
    citations: [c("Génesis", 11, 27, 32), c("Hechos", 7, 2, 4)],
    people: ["terah", "abram", "sara", "nahor"],
  },
  {
    id: "haran",
    name: "Harán",
    modernName: "Harran, Turquía",
    region: "Mesopotamia",
    lon: 39.03,
    lat: 36.87,
    description:
      "Ciudad de la alta Mesopotamia donde se estableció Taré con Abram, Sarai y Lot tras salir de Ur. Allí murió Taré. Desde Harán partió Abram hacia Canaán, y allí Jacob sirvió a Labán y tomó esposas. Rebeca era natural de esta región.",
    citations: [c("Génesis", 11, 31, 32), c("Génesis", 12, 1, 5), c("Génesis", 24, 10, 61)],
    people: ["terah", "abram", "sara", "lot", "rebeca", "jacob", "laban", "raquel", "lea"],
  },
  {
    id: "ninive",
    name: "Nínive",
    modernName: "Cerca de Mosul, Irak",
    region: "Mesopotamia",
    lon: 43.15,
    lat: 36.36,
    description:
      "Capital de Asiria junto al río Tigris. Dios envió a Jonás a predicar allí; la ciudad se arrepintió y fue perdonada. El profeta Nahúm anunció su caída como juicio divino.",
    citations: [c("Jonás", 1, 2), c("Jonás", 3, 1, 10), c("Nahúm", 1, 1, 3)],
    people: ["jonas", "nahum"],
  },
  {
    id: "babilonia",
    name: "Babilonia",
    region: "Mesopotamia",
    lon: 44.42,
    lat: 32.54,
    description:
      "Capital del imperio neobabilónico, conquistada por Nabucodonosor. Aquí fueron deportados los judíos tras la caída de Jerusalén (586 a.C.). Daniel sirvió en su corte, Ezequiel profetizó entre los cautivos junto al río Chebar y desde aquí partieron los repatriados con Zorobabel y Esdras.",
    citations: [c("2 Reyes", 25, 1, 21), c("Daniel", 1, 1, 7), c("Ezequiel", 1, 1, 3), c("Esdras", 1, 1, 11)],
    people: ["daniel", "ezequiel", "sedequias", "esdras"],
  },
  {
    id: "susa",
    name: "Susa",
    altNames: ["Shushan"],
    modernName: "Shush, Irán",
    region: "Mesopotamia",
    lon: 48.26,
    lat: 32.19,
    description:
      "Residencia de invierno de los reyes persas. En su ciudadela vivieron Mardoqueo y Ester, y allí se desarrolló la historia de Purim. Nehemías servía como copero del rey en Susa cuando supo de las ruinas de Jerusalén.",
    citations: [c("Ester", 1, 1, 9), c("Ester", 2, 5, 7), c("Nehemías", 1, 1, 2)],
    people: ["asueros", "ester", "mardoqueo", "nehemias", "daniel"],
  },

  {
    id: "siquem",
    name: "Siquem",
    region: "Canaán y Levante",
    lon: 35.28,
    lat: 32.21,
    description:
      "Ciudad en el corazón de Canaán, entre los montes Ebal y Gerizim. Abram edificó allí su primer altar en la tierra prometida; Jacob se estableció y compró una heredad. Josué reunió a las tribus para la renovación del pacto y allí fueron sepultados los huesos de José.",
    citations: [c("Génesis", 12, 6, 7), c("Génesis", 33, 18, 20), c("Josué", 24, 1, 28)],
    people: ["abram", "jacob", "josue", "jose"],
  },
  {
    id: "betel",
    name: "Betel",
    altNames: ["Luz"],
    region: "Canaán y Levante",
    lon: 35.22,
    lat: 31.93,
    description:
      "«Casa de Dios». Aquí Jacob, huyendo de Esaú, soñó con la escalera que unía cielo y tierra y erigió una piedra como memorial. Abram también levantó un altar entre Betel y Hai. Más tarde fue un santuario importante del reino del norte.",
    citations: [c("Génesis", 12, 8), c("Génesis", 28, 10, 22), c("Génesis", 35, 1, 15)],
    people: ["abram", "jacob"],
  },
  {
    id: "hebron",
    name: "Hebrón",
    altNames: ["Quiriat-arba"],
    region: "Canaán y Levante",
    lon: 35.1,
    lat: 31.53,
    description:
      "Ciudad de los montes de Judá. Abram se estableció junto al encinar de Mamre y compró la cueva de Macpela para sepultar a Sara; allí fueron enterrados Abraham, Isaac, Jacob, Rebeca y Lea. David reinó en Hebrón siete años antes de conquistar Jerusalén. Caleb la recibió como heredad.",
    citations: [c("Génesis", 13, 18), c("Génesis", 23, 1, 20), c("2 Samuel", 5, 1, 5)],
    people: ["abram", "sara", "isaac", "rebeca", "jacob", "lea", "david", "caleb-explorador"],
  },
  {
    id: "sodoma",
    name: "Sodoma",
    region: "Canaán y Levante",
    lon: 35.45,
    lat: 31.1,
    description:
      "Ciudad de la llanura del Jordán, cerca del mar Muerto, famosa por su maldad. Dios la destruyó con fuego y azufre; Lot y sus hijas escaparon a Zoar. Jesús la citó como ejemplo de juicio.",
    citations: [c("Génesis", 13, 10, 13), c("Génesis", 19, 1, 29)],
    people: ["abram", "lot"],
  },
  {
    id: "gerar",
    name: "Gerar",
    region: "Canaán y Levante",
    lon: 34.55,
    lat: 31.38,
    description:
      "Ciudad filistea del Neguev. Allí Abraham y Sara peregrinaron y el rey Abimelec tomó a Sara, creyendo que era hermana de Abraham. Isaac también habitó en Gerar y cavó pozos que los filisteos disputaron.",
    citations: [c("Génesis", 20, 1, 18), c("Génesis", 26, 1, 6)],
    people: ["abram", "sara", "isaac", "rebeca"],
  },
  {
    id: "beerseba",
    name: "Beerseba",
    altNames: ["Berseba"],
    region: "Canaán y Levante",
    lon: 34.79,
    lat: 31.25,
    description:
      "«Pozo del juramento». Abraham y Abimelec pactaron allí y Abraham plantó un tamarisco. Isaac edificó un altar y Jacob salió de Beerseba hacia Egipto. Fue el límite sur tradicional de la tierra de Israel.",
    citations: [c("Génesis", 21, 22, 34), c("Génesis", 46, 1, 7)],
    people: ["abram", "isaac", "jacob"],
  },
  {
    id: "jerico",
    name: "Jericó",
    region: "Canaán y Levante",
    lon: 35.44,
    lat: 31.87,
    description:
      "Ciudad amurallada de la llanura del Jordán. Josué la tomó tras siete días de marcha y gritos de victoria; Rahab y su familia fueron salvadas. Eliseo purificó sus aguas. Jesús pasó por ella camino de Jerusalén.",
    citations: [c("Josué", 6, 1, 27), c("2 Reyes", 2, 19, 22)],
    people: ["josue", "rahab", "eliseo"],
  },
  {
    id: "silo",
    name: "Silo",
    region: "Canaán y Levante",
    lon: 35.29,
    lat: 32.06,
    description:
      "Santuario donde estuvo el arca del pacto durante el período de los jueces. Allí servía Elí con sus hijos, Ana oró por un hijo y Samuel fue criado y llamado por Dios. El arca fue capturada por los filisteos en Eben-ezer.",
    citations: [c("1 Samuel", 1, 1, 28), c("1 Samuel", 3, 1, 21), c("1 Samuel", 4, 1, 11)],
    people: ["elcana", "ana-madre-samuel", "eli", "ofni", "finees-sacerdote", "samuel"],
  },
  {
    id: "mizpa",
    name: "Mizpa",
    region: "Canaán y Levante",
    lon: 35.2,
    lat: 31.9,
    description:
      "Lugar de asamblea en Benjamín. Samuel reunió allí a Israel, derrotó a los filisteos con la piedra de Eben-ezer y renovó el pacto. Saúl fue presentado como rey en Mizpa.",
    citations: [c("1 Samuel", 7, 5, 12), c("1 Samuel", 10, 17, 24)],
    people: ["samuel", "saul"],
  },
  {
    id: "gabaa",
    name: "Gabaa",
    altNames: ["Gabaa de Benjamín", "Ramá"],
    region: "Canaán y Levante",
    lon: 35.23,
    lat: 31.85,
    description:
      "Ciudad de Benjamín, hogar de Saúl y escenario de buena parte de su reinado. Cerca estaba Ramá, donde Samuel tenía su casa y donde David se refugió huyendo del rey.",
    citations: [c("1 Samuel", 10, 26), c("1 Samuel", 11, 4), c("1 Samuel", 19, 18, 24)],
    people: ["saul", "jonatan", "samuel", "david"],
  },
  {
    id: "jerusalen",
    name: "Jerusalén",
    altNames: ["Jebús", "Sion", "Ciudad de David"],
    region: "Canaán y Levante",
    lon: 35.23,
    lat: 31.78,
    description:
      "Antigua Jebús, conquistada por David y convertida en capital de Israel. Salomón edificó el templo; aquí predicaron los profetas, fue destruida por Babilonia y por Roma, y en Pentecostés nació la iglesia. En sus alrededores Jesús fue crucificado y resucitó.",
    citations: [
      c("2 Samuel", 5, 6, 10),
      c("1 Reyes", 8, 1, 21),
      c("Lucas", 19, 28, 44),
      c("Hechos", 2, 1, 41),
    ],
    people: [
      "david",
      "salomon",
      "roboam",
      "ezequias",
      "josias",
      "sedequias",
      "jeremias",
      "jesus",
      "pedro",
      "juan-apostol",
      "esteban",
      "nicodemo",
      "jose-arimatea",
    ],
  },
  {
    id: "belen",
    name: "Belén",
    altNames: ["Belén Efrata", "Efrata"],
    region: "Canaán y Levante",
    lon: 35.2,
    lat: 31.705,
    description:
      "«Casa del pan», en Judá. Aquí volvió Noemí con Rut, nació David y fue ungido por Samuel. El profeta Miqueas anunció que de Belén saldría el gobernante de Israel; allí nació Jesús y lo visitaron los magos.",
    citations: [
      c("Rut", 1, 19, 22),
      c("1 Samuel", 16, 1, 13),
      c("Miqueas", 5, 2),
      c("Lucas", 2, 1, 20),
    ],
    people: ["rut", "elimelec", "noemi", "jese", "david", "jesus", "maria", "jose-mt"],
  },
  {
    id: "nazaret",
    name: "Nazaret",
    region: "Canaán y Levante",
    lon: 35.3,
    lat: 32.7,
    description:
      "Pequeña aldea de Galilea. Allí el ángel Gabriel anunció a María el nacimiento de Jesús; José y María se establecieron tras volver de Egipto. Jesús se crió en Nazaret y en su sinagoga leyó a Isaías, pero sus paisanos no lo recibieron.",
    citations: [c("Lucas", 1, 26, 38), c("Mateo", 2, 19, 23), c("Lucas", 4, 16, 30)],
    people: ["maria", "jose-mt", "jesus"],
  },
  {
    id: "cana",
    name: "Caná de Galilea",
    region: "Canaán y Levante",
    lon: 35.34,
    lat: 32.75,
    description:
      "Aldea galilea donde Jesús realizó su primer milagro: convirtió el agua en vino durante una boda. Allí sanó también al hijo de un oficial del rey. Natanael (Bartolomé) era de Caná.",
    citations: [c("Juan", 2, 1, 11), c("Juan", 4, 46, 54), c("Juan", 21, 1, 2)],
    people: ["jesus", "maria", "bartolome"],
  },
  {
    id: "cafarnaum",
    name: "Cafarnaúm",
    region: "Canaán y Levante",
    lon: 35.575,
    lat: 32.88,
    description:
      "Ciudad de pescadores a orillas del mar de Galilea. Jesús la hizo su centro de ministerio en Galilea; allí llamó a Pedro y Andrés, sanó a la suegra de Pedro, a un paralítico y a un endemoniado, y enseñó en la sinagoga.",
    citations: [c("Mateo", 4, 12, 17), c("Mateo", 9, 1, 9), c("Marcos", 1, 21, 34)],
    people: ["jesus", "pedro", "andres", "mateo-apostol", "santiago-zebedeo", "juan-apostol"],
  },
  {
    id: "mar-galilea",
    name: "Mar de Galilea",
    altNames: ["Lago de Genesaret", "Mar de Tiberias"],
    region: "Canaán y Levante",
    lon: 35.59,
    lat: 32.8,
    description:
      "Lago de agua dulce en el norte de Israel. Jesús llamó a sus primeros discípulos junto a sus orillas, calmó la tempestad, caminó sobre las aguas, enseñó desde una barca y se apareció resucitado a siete discípulos.",
    citations: [c("Mateo", 4, 18, 22), c("Mateo", 8, 23, 27), c("Juan", 21, 1, 14)],
    people: ["jesus", "pedro", "andres", "santiago-zebedeo", "juan-apostol", "bartolome"],
  },
  {
    id: "samaria",
    name: "Samaria",
    region: "Canaán y Levante",
    lon: 35.2,
    lat: 32.28,
    description:
      "Capital del reino del norte, fundada por Omri y engrandecida por Acab. Cayó ante Asiria en 722 a.C. En el Nuevo Testamento, Jesús conversó con la mujer samaritana junto al pozo de Jacob y muchos samaritanos creyeron.",
    citations: [c("1 Reyes", 16, 23, 24), c("2 Reyes", 17, 1, 6), c("Juan", 4, 1, 42)],
    people: ["omri", "acab", "jesus"],
  },
  {
    id: "jezreel",
    name: "Jezreel",
    region: "Canaán y Levante",
    lon: 35.33,
    lat: 32.56,
    description:
      "Ciudad del valle de Jezreel, junto al palacio de Acab y Jezabel. Allí Nabot fue condenado injustamente por su viña; Jehú ejecutó el juicio de Dios sobre la casa de Acab y Jezabel murió arrojada desde la ventana.",
    citations: [c("1 Reyes", 21, 1, 29), c("2 Reyes", 9, 30, 37)],
    people: ["acab", "jezabel", "jehu"],
  },

  {
    id: "egipto",
    name: "Egipto (Gosén)",
    altNames: ["Gosén", "Tierra de Egipto"],
    region: "Egipto",
    lon: 31.8,
    lat: 30.6,
    description:
      "Valle del Nilo. José fue vendido allí, ascendió a gobernador y estableció a su familia en la región de Gosén. Los israelitas crecieron y fueron esclavizados hasta que Dios los libró por mano de Moisés.",
    citations: [c("Génesis", 37, 28), c("Génesis", 46, 28, 34), c("Éxodo", 1, 1, 14)],
    people: ["jose", "jacob", "moises", "aaron", "levi", "efrain", "manases"],
  },
  {
    id: "madian",
    name: "Madián",
    region: "Desierto y Sinaí",
    lon: 35.0,
    lat: 28.5,
    description:
      "Región desértica al este del golfo de Aqaba y del Sinaí. Moisés huyó allí tras matar a un egipcio, se casó con Séfora, hija de Jetro, y apacentó el rebaño hasta que Dios lo llamó desde la zarza ardiente.",
    citations: [c("Éxodo", 2, 15, 22), c("Éxodo", 3, 1, 6)],
    people: ["moises"],
  },
  {
    id: "sinai",
    name: "Monte Sinaí",
    altNames: ["Horeb"],
    region: "Desierto y Sinaí",
    lon: 33.97,
    lat: 28.54,
    description:
      "Montaña sagrada donde Dios se reveló a Moisés en la zarza ardiente y donde Israel recibió la Ley entre truenos, relámpagos y el sonido de la trompeta. Allí se levantó el tabernáculo. Elías peregrinó hasta Horeb y oyó el silbo apacible de Dios.",
    citations: [c("Éxodo", 3, 1, 12), c("Éxodo", 19, 1, 25), c("1 Reyes", 19, 8)],
    people: ["moises", "aaron", "josue", "elias"],
  },
  {
    id: "cades-barnea",
    name: "Cades-barnea",
    region: "Desierto y Sinaí",
    lon: 34.55,
    lat: 30.65,
    description:
      "Oasis del desierto de Parán, punto de partida de los doce espías enviados a Canaán. Ante el informe de los diez espías el pueblo se rebeló y Dios lo condenó a vagar cuarenta años. Solo Caleb y Josué entraron en la tierra.",
    citations: [c("Números", 13, 1, 33), c("Números", 14, 1, 38)],
    people: ["moises", "aaron", "josue", "caleb-explorador"],
  },
  {
    id: "moab",
    name: "Moab",
    altNames: ["Monte Nebo", "Campos de Moab"],
    region: "Canaán y Levante",
    lon: 35.8,
    lat: 31.5,
    description:
      "Meseta al oriente del mar Muerto. Desde el monte Nebo Moisés contempló la tierra prometida antes de morir. En los días de los jueces, Elimelec y Noemí emigraron a Moab; allí Rut conoció a Noemí y volvió con ella a Belén.",
    citations: [c("Números", 22, 1), c("Deuteronomio", 34, 1, 12), c("Rut", 1, 1, 5)],
    people: ["moises", "rut", "elimelec", "noemi", "orfa", "david"],
  },

  {
    id: "damasco",
    name: "Damasco",
    modernName: "Damasco, Siria",
    region: "Canaán y Levante",
    lon: 36.29,
    lat: 33.51,
    description:
      "Antigua ciudad de Siria. Saulo de Tarso iba camino de Damasco para arrestar a los discípulos cuando el Señor resucitado se le apareció en una luz deslumbrante; allí fue bautizado y comenzó a predicar a Jesús.",
    citations: [c("Hechos", 9, 1, 25), c("2 Corintios", 11, 32, 33)],
    people: ["pablo"],
  },
  {
    id: "antioquia",
    name: "Antioquía de Siria",
    modernName: "Antakya, Turquía",
    region: "Canaán y Levante",
    lon: 36.16,
    lat: 36.2,
    description:
      "Gran ciudad cosmopolita donde por primera vez se llamó «cristianos» a los discípulos. Bernabé llevó allí a Saulo; la iglesia envió a Bernabé y Saulo al primer viaje misionero. Allí Pablo reprendió a Pedro por su hipocresía con los gentiles.",
    citations: [c("Hechos", 11, 19, 30), c("Hechos", 13, 1, 3), c("Gálatas", 2, 11, 14)],
    people: ["bernabe", "pablo", "pedro"],
  },
  {
    id: "efeso",
    name: "Éfeso",
    modernName: "Selçuk, Turquía",
    region: "Asia Menor y Grecia",
    lon: 27.34,
    lat: 37.94,
    description:
      "Ciudad portuaria de Asia Menor, famosa por el templo de Artemisa. Pablo permaneció allí más de dos años y enseñó en la escuela de Tiranno; Priscila y Aquila instruyeron a Apolo. A ella se dirige la carta a los Efesios y la primera de las siete cartas del Apocalipsis.",
    citations: [c("Hechos", 18, 18, 28), c("Hechos", 19, 1, 40), c("Efesios", 1, 1, 2)],
    people: ["pablo", "priscila", "aquila", "timoteo", "juan-apostol"],
  },
  {
    id: "patmos",
    name: "Patmos",
    modernName: "Isla de Patmos, Grecia",
    region: "Asia Menor y Grecia",
    lon: 26.55,
    lat: 37.31,
    description:
      "Pequeña isla del mar Egeo donde Juan fue desterrado «por causa de la palabra de Dios y del testimonio de Jesucristo». Allí, en el día del Señor, recibió las visiones del Apocalipsis.",
    citations: [c("Apocalipsis", 1, 9, 11)],
    people: ["juan-apostol"],
  },
  {
    id: "filipos",
    name: "Filipos",
    modernName: "Cerca de Kavala, Grecia",
    region: "Asia Menor y Grecia",
    lon: 24.29,
    lat: 41.01,
    description:
      "Ciudad romana de Macedonia, primera escala europea de Pablo. Allí Lidia y su familia creyeron junto al río; Pablo y Silas fueron azotados y encarcelados, y un terremoto abrió las puertas. La iglesia de Filipos apoyó generosamente al apóstol.",
    citations: [c("Hechos", 16, 11, 40), c("Filipenses", 1, 1, 11)],
    people: ["pablo", "lidia", "timoteo"],
  },
  {
    id: "corinto",
    name: "Corinto",
    modernName: "Corinto, Grecia",
    region: "Asia Menor y Grecia",
    lon: 22.93,
    lat: 37.94,
    description:
      "Ciudad comercial de Acaya, famosa por su puerto y su mezcla de culturas. Pablo vivió allí año y medio, trabajó como tejedor con Aquila y Priscila y escribió a los tesalonicenses. A esta iglesia dirigió sus dos cartas a los Corintios.",
    citations: [c("Hechos", 18, 1, 18), c("1 Corintios", 1, 1, 3)],
    people: ["pablo", "priscila", "aquila"],
  },
  {
    id: "roma",
    name: "Roma",
    modernName: "Roma, Italia",
    region: "Italia",
    lon: 12.5,
    lat: 41.9,
    description:
      "Capital del imperio. Pablo llegó preso y predicó allí abiertamente durante dos años; a la iglesia de Roma dirigió su carta más extensa. Según la tradición muy temprana, Pedro y Pablo sufrieron martirio en Roma bajo Nerón. Había una comunidad judía y cristiana importante, con Priscila y Aquila entre sus miembros.",
    citations: [c("Hechos", 28, 16, 31), c("Romanos", 1, 1, 7), c("Romanos", 16, 3, 5)],
    people: ["pablo", "pedro", "priscila", "aquila"],
  },
];

export const placeById = new Map(places.map((place) => [place.id, place]));

export function placesForPerson(personId: string): Place[] {
  return places.filter((place) => place.people.includes(personId));
}

/** Comprueba que los personajes citados en los lugares existan. */
export function validatePlaces(peopleIds: Set<string>): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const place of places) {
    if (seen.has(place.id)) problems.push(`Lugar duplicado: ${place.id}`);
    seen.add(place.id);
    for (const personId of place.people) {
      if (!peopleIds.has(personId)) {
        problems.push(`Lugar ${place.id}: personaje inexistente «${personId}»`);
      }
    }
  }
  return problems;
}
