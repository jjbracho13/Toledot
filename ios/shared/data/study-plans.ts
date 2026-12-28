export type PlanStep = {
  title: string;
  focus: string;
  description: string;
  people: string[];
  citations: { book: string; chapter: number; verseStart: number; verseEnd?: number }[];
};

export type StudyPlan = {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  days: number;
  level: "Inicial" | "Intermedio" | "Avanzado";
  accent: string;
  steps: PlanStep[];
};

export const studyPlans: StudyPlan[] = [
  {
    id: "patriarcas-7-dias",
    name: "Los patriarcas en 7 días",
    subtitle: "De Adán a José",
    description:
      "Un recorrido de una semana por los rostros que sostienen el libro de Génesis: la creación, la caída, el diluvio, el llamado de Abraham y la historia de José.",
    days: 7,
    level: "Inicial",
    accent: "Génesis 1–50",
    steps: [
      {
        title: "El principio y la caída",
        focus: "Adán, Eva y la promesa",
        description:
          "Lee Génesis 1–3 y observa cómo la genealogía de la humanidad comienza en Adán y cómo la promesa de la descendencia aparece ya tras la caída.",
        people: ["adam", "eva", "cain", "abel", "set"],
        citations: [
          { book: "Génesis", chapter: 1, verseStart: 26, verseEnd: 31 },
          { book: "Génesis", chapter: 3, verseStart: 15, verseEnd: 24 },
          { book: "Génesis", chapter: 4, verseStart: 25, verseEnd: 26 },
        ],
      },
      {
        title: "Diez generaciones hasta Noé",
        focus: "La línea de Set",
        description:
          "Recorre Génesis 5 y anota las edades. Compara la longevidad de los patriarcas antediluvianos y el significado de Enoc, «que caminó con Dios».",
        people: ["enos", "enoc", "matusalen", "lamec", "noe"],
        citations: [
          { book: "Génesis", chapter: 5, verseStart: 1, verseEnd: 32 },
          { book: "Génesis", chapter: 6, verseStart: 5, verseEnd: 13 },
        ],
      },
      {
        title: "El diluvio y el pacto con Noé",
        focus: "Noé, Sem, Cam y Jafet",
        description:
          "Lee Génesis 6–9 y señala el pacto del arco iris. Observa cómo la tabla de las naciones (Génesis 10) reparte la humanidad entre los hijos de Noé.",
        people: ["noe", "sem", "cam", "jafet", "nimrod"],
        citations: [
          { book: "Génesis", chapter: 8, verseStart: 1, verseEnd: 22 },
          { book: "Génesis", chapter: 9, verseStart: 1, verseEnd: 17 },
          { book: "Génesis", chapter: 10, verseStart: 1, verseEnd: 32 },
        ],
      },
      {
        title: "El llamado de Abraham",
        focus: "De Ur a Canaán",
        description:
          "Génesis 12 marca un giro: Dios llama a Abram y promete bendecir a todas las familias de la tierra. Sigue el viaje desde Ur y Harán hasta Siquem y Egipto.",
        people: ["terah", "abram", "sara", "lot"],
        citations: [
          { book: "Génesis", chapter: 12, verseStart: 1, verseEnd: 9 },
          { book: "Génesis", chapter: 14, verseStart: 17, verseEnd: 24 },
          { book: "Génesis", chapter: 15, verseStart: 1, verseEnd: 21 },
        ],
      },
      {
        title: "Isaac, Jacob y Esaú",
        focus: "La promesa pasa a la siguiente generación",
        description:
          "Del sacrificio en el monte Moriah al sueño de Betel y la lucha de Jacob en Peniel. Fíjate en cómo la elección divina no sigue siempre el orden natural.",
        people: ["isaac", "rebeca", "jacob", "esau"],
        citations: [
          { book: "Génesis", chapter: 22, verseStart: 1, verseEnd: 19 },
          { book: "Génesis", chapter: 25, verseStart: 19, verseEnd: 34 },
          { book: "Génesis", chapter: 28, verseStart: 10, verseEnd: 22 },
          { book: "Génesis", chapter: 32, verseStart: 22, verseEnd: 32 },
        ],
      },
      {
        title: "Los doce hijos de Jacob",
        focus: "Las tribus de Israel",
        description:
          "Lee Génesis 29–35 y 49. Relaciona a cada hijo con su madre y observa la bendición profética de Jacob sobre Judá y José.",
        people: ["jacob", "lea", "raquel", "juda", "jose", "benjamin"],
        citations: [
          { book: "Génesis", chapter: 29, verseStart: 31, verseEnd: 35 },
          { book: "Génesis", chapter: 35, verseStart: 16, verseEnd: 29 },
          { book: "Génesis", chapter: 49, verseStart: 1, verseEnd: 28 },
        ],
      },
      {
        title: "José en Egipto",
        focus: "La providencia y el reencuentro",
        description:
          "La historia de José muestra cómo Dios conduce los hilos incluso en la traición y la cárcel. Termina leyendo el reencuentro con sus hermanos y la genealogía que desciende de Judá.",
        people: ["jose", "manases", "efrain", "juda"],
        citations: [
          { book: "Génesis", chapter: 37, verseStart: 1, verseEnd: 36 },
          { book: "Génesis", chapter: 41, verseStart: 37, verseEnd: 57 },
          { book: "Génesis", chapter: 45, verseStart: 1, verseEnd: 28 },
          { book: "Génesis", chapter: 50, verseStart: 15, verseEnd: 26 },
        ],
      },
    ],
  },
  {
    id: "reyes-profetas-7-dias",
    name: "Reyes y profetas en 7 días",
    subtitle: "De Saúl al exilio",
    description:
      "Siete días para recorrer la monarquía de Israel y Judá junto a los profetas que confrontaron a sus reyes: Elías, Isaías, Jeremías y Ezequiel.",
    days: 7,
    level: "Intermedio",
    accent: "1 Samuel – 2 Reyes",
    steps: [
      {
        title: "Saúl y David",
        focus: "El rey que Dios elige",
        description:
          "Compara el ascenso de Saúl con la unción de David en Belén. Observa el papel de Samuel como último juez y profeta que unge a los primeros reyes.",
        people: ["saul", "david", "samuel", "jonatan", "jese"],
        citations: [
          { book: "1 Samuel", chapter: 9, verseStart: 1, verseEnd: 27 },
          { book: "1 Samuel", chapter: 16, verseStart: 1, verseEnd: 13 },
          { book: "1 Samuel", chapter: 17, verseStart: 1, verseEnd: 54 },
        ],
      },
      {
        title: "El pacto davídico",
        focus: "Una casa eterna",
        description:
          "Lee 2 Samuel 7: David quiere edificar casa a Dios y Dios edifica casa a David. Esta promesa será el eje de la esperanza mesiánica.",
        people: ["david", "natan-profeta", "salomon", "batsabe"],
        citations: [
          { book: "2 Samuel", chapter: 7, verseStart: 1, verseEnd: 29 },
          { book: "1 Reyes", chapter: 1, verseStart: 28, verseEnd: 40 },
        ],
      },
      {
        title: "Salomón y la división del reino",
        focus: "Templo, sabiduría y ruptura",
        description:
          "El templo de Salomón y la división tras su muerte: Roboam desprecia el consejo de los ancianos y Jeroboam I guía al reino del norte.",
        people: ["salomon", "roboam", "jeroboam-i"],
        citations: [
          { book: "1 Reyes", chapter: 3, verseStart: 1, verseEnd: 15 },
          { book: "1 Reyes", chapter: 8, verseStart: 1, verseEnd: 30 },
          { book: "1 Reyes", chapter: 12, verseStart: 1, verseEnd: 24 },
        ],
      },
      {
        title: "Acab, Jezabel y Elías",
        focus: "El Carmelo y el silbo apacible",
        description:
          "El enfrentamiento entre el culto de Baal y el Dios de Israel. No pases por alto el capítulo 19: el profeta desanimado recibe pan, descanso y una nueva misión.",
        people: ["acab", "jezabel", "elias", "eliseo", "omri"],
        citations: [
          { book: "1 Reyes", chapter: 17, verseStart: 1, verseEnd: 24 },
          { book: "1 Reyes", chapter: 18, verseStart: 20, verseEnd: 46 },
          { book: "1 Reyes", chapter: 19, verseStart: 1, verseEnd: 21 },
        ],
      },
      {
        title: "Eliseo y los profetas del siglo VIII",
        focus: "Jonás, Amós y Oseas",
        description:
          "Los milagros de Eliseo y la predicación de Jonás a Nínive, Amós a Israel y Oseas al pueblo infiel. Lee el capítulo 11 de Oseas como una ventana al corazón de Dios.",
        people: ["eliseo", "jonas", "amos", "oseas", "jeroboam-ii"],
        citations: [
          { book: "2 Reyes", chapter: 5, verseStart: 1, verseEnd: 27 },
          { book: "Jonás", chapter: 1, verseStart: 1, verseEnd: 16 },
          { book: "Amós", chapter: 5, verseStart: 21, verseEnd: 24 },
          { book: "Oseas", chapter: 11, verseStart: 1, verseEnd: 11 },
        ],
      },
      {
        title: "Isaías, Ezequías y la amenaza asiria",
        focus: "El Emanuel y el Siervo",
        description:
          "La caída de Samaria (722 a.C.) y la invasión de Senaquerib contra Jerusalén. Isaías anuncia juicio y esperanza: el Emanuel, el Príncipe de Paz y el Siervo sufriente de Isaías 53.",
        people: ["isaias", "ezequias", "acaz", "miqueas"],
        citations: [
          { book: "2 Reyes", chapter: 17, verseStart: 1, verseEnd: 23 },
          { book: "2 Reyes", chapter: 19, verseStart: 1, verseEnd: 20 },
          { book: "Isaías", chapter: 7, verseStart: 10, verseEnd: 17 },
          { book: "Isaías", chapter: 53, verseStart: 1, verseEnd: 12 },
        ],
      },
      {
        title: "Jerusalén, Jeremías y el exilio",
        focus: "El nuevo pacto",
        description:
          "Josías reforma, pero la rebelión de Sedequías lleva a la destrucción del templo en 586 a.C. En medio del desastre, Jeremías anuncia un pacto escrito en el corazón.",
        people: ["josias", "sedequias", "jeremias", "ezequiel", "daniel"],
        citations: [
          { book: "2 Reyes", chapter: 25, verseStart: 1, verseEnd: 21 },
          { book: "Jeremías", chapter: 31, verseStart: 31, verseEnd: 34 },
          { book: "Ezequiel", chapter: 37, verseStart: 1, verseEnd: 14 },
          { book: "Daniel", chapter: 6, verseStart: 1, verseEnd: 28 },
        ],
      },
    ],
  },
  {
    id: "vida-jesus-7-dias",
    name: "La vida de Jesús en 7 días",
    subtitle: "De Belén a la resurrección",
    description:
      "Siete días para leer los Evangelios con las genealogías de Mateo y Lucas, el testimonio del Bautista y los discípulos que lo siguieron.",
    days: 7,
    level: "Inicial",
    accent: "Mateo · Marcos · Lucas · Juan",
    steps: [
      {
        title: "Las dos genealogías",
        focus: "Mateo 1 y Lucas 3",
        description:
          "Compara las genealogías de Jesús. Mateo remonta hasta Abraham y organiza en tres bloques de catorce; Lucas remonta hasta Adán y hasta Dios.",
        people: ["jesus", "maria", "jose-mt", "david", "abram", "adam"],
        citations: [
          { book: "Mateo", chapter: 1, verseStart: 1, verseEnd: 17 },
          { book: "Lucas", chapter: 3, verseStart: 23, verseEnd: 38 },
        ],
      },
      {
        title: "Anuncio y nacimiento",
        focus: "María, José y Juan el Bautista",
        description:
          "Lee Lucas 1–2: la anunciación a María, el cántico de María y la visita de los magos. Observa cómo las promesas del Antiguo Testamento confluyen en Belén.",
        people: ["maria", "jose-mt", "juan-bautista", "zacharias", "elizabeth"],
        citations: [
          { book: "Lucas", chapter: 1, verseStart: 26, verseEnd: 56 },
          { book: "Lucas", chapter: 2, verseStart: 1, verseEnd: 20 },
          { book: "Mateo", chapter: 2, verseStart: 1, verseEnd: 12 },
        ],
      },
      {
        title: "Bautismo y primeros discípulos",
        focus: "El Cordero de Dios",
        description:
          "El ministerio de Juan prepara el camino. Jesús es bautizado y llama a sus primeros discípulos junto al Jordán y al mar de Galilea.",
        people: ["juan-bautista", "jesus", "andres", "pedro", "juan-apostol", "felipe-apostol"],
        citations: [
          { book: "Mateo", chapter: 3, verseStart: 1, verseEnd: 17 },
          { book: "Juan", chapter: 1, verseStart: 29, verseEnd: 51 },
          { book: "Mateo", chapter: 4, verseStart: 18, verseEnd: 22 },
        ],
      },
      {
        title: "Sermón del monte y milagros",
        focus: "El reino en palabras y obras",
        description:
          "Lee Mateo 5–7 y algunos de los milagros de Marcos. Fíjate en cómo las bienaventuranzas describen un reino al revés de las prioridades humanas.",
        people: ["jesus", "pedro", "mateo-apostol", "tomas"],
        citations: [
          { book: "Mateo", chapter: 5, verseStart: 1, verseEnd: 16 },
          { book: "Marcos", chapter: 4, verseStart: 35, verseEnd: 41 },
          { book: "Juan", chapter: 6, verseStart: 1, verseEnd: 14 },
        ],
      },
      {
        title: "Parábolas y la mesa compartida",
        focus: "Marta, María y Lázaro",
        description:
          "Jesús come con publicanos y pecadores, enseña sobre el buen pastor y resucita a Lázaro. En Betania, Marta sirve y María escucha.",
        people: ["jesus", "marta", "maria-betania", "lazaro", "maria-magdalena"],
        citations: [
          { book: "Lucas", chapter: 10, verseStart: 38, verseEnd: 42 },
          { book: "Juan", chapter: 10, verseStart: 1, verseEnd: 18 },
          { book: "Juan", chapter: 11, verseStart: 1, verseEnd: 45 },
        ],
      },
      {
        title: "La pasión",
        focus: "Última cena, Getsemaní y la cruz",
        description:
          "Lee la última cena, el lavado de pies y la crucifixión. Observa las citas del Antiguo Testamento que los evangelistas ven cumplidas en la cruz.",
        people: ["jesus", "pedro", "judas-iscariote", "pablo", "pedro", "juan-apostol"],
        citations: [
          { book: "Juan", chapter: 13, verseStart: 1, verseEnd: 17 },
          { book: "Mateo", chapter: 26, verseStart: 36, verseEnd: 56 },
          { book: "Juan", chapter: 19, verseStart: 17, verseEnd: 30 },
        ],
      },
      {
        title: "Resurrección y misión",
        focus: "Testigos y apóstoles",
        description:
          "La tumba vacía cambia a los discípulos. Jesús se aparece a María Magdalena, a Tomás y a los once, y envía a la iglesia a todas las naciones.",
        people: ["jesus", "maria-magdalena", "tomas", "pedro", "pablo", "matias"],
        citations: [
          { book: "Juan", chapter: 20, verseStart: 1, verseEnd: 29 },
          { book: "Mateo", chapter: 28, verseStart: 16, verseEnd: 20 },
          { book: "Hechos", chapter: 1, verseStart: 1, verseEnd: 11 },
        ],
      },
    ],
  },
];

export const studyPlanById = new Map(studyPlans.map((plan) => [plan.id, plan]));
