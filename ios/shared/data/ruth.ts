import { c, type SeedPerson } from "./types";

/**
 * El libro de Rut: la familia de Elimelec y Noemí en Moab y el regreso a
 * Belén, donde Rut se convierte en antepasada de David.
 */
export const ruthPeople: SeedPerson[] = [
  {
    id: "elimelec",
    name: "Elimelec",
    altNames: ["Elimelech"],
    gender: "male",
    title: "Esposo de Noemí, de Belén de Judá",
    meaning: "Mi Dios es rey",
    description:
      "Efrateo de Belén de Judá, esposo de Noemí y padre de Mahlón y Quelión. A causa del hambre emigró con su familia a los campos de Moab, donde murió.",
    spouses: ["noemi"],
    tribe: "Judá",
    sortOrder: 932,
    generation: 28,
    citations: [c("Rut", 1, 1, 3), c("Rut", 2, 1), c("Rut", 4, 3)],
  },
  {
    id: "noemi",
    name: "Noemí",
    altNames: ["Naomi", "Mara"],
    gender: "female",
    title: "Suegra de Rut, de Belén",
    meaning: "Agradable; mi delicia",
    description:
      "Esposa de Elimelec y madre de Mahlón y Quelión. Tras diez años en Moab quedó viuda y sin hijos. Al volver a Belén pidió que la llamaran Mara («amarga»), pero reconoció la mano de Dios. Su nuera Rut se unió a ella y llegó a ser bisabuela de David.",
    spouses: ["elimelec"],
    tribe: "Judá",
    sortOrder: 933,
    generation: 28,
    tags: ["mujer", "madre"],
    citations: [
      c("Rut", 1, 1, 22),
      c("Rut", 2, 1, 2),
      c("Rut", 4, 13, 17),
    ],
  },
  {
    id: "mahlon",
    name: "Mahlón",
    altNames: ["Mahlon"],
    gender: "male",
    title: "Primer esposo de Rut",
    description:
      "Hijo de Elimelec y Noemí, de Belén. Se casó con Rut, la moabita, y murió en Moab sin descendencia. Booz lo rescató como pariente redentor para levantar el nombre del difunto.",
    father: "elimelec",
    mother: "noemi",
    spouses: ["rut"],
    tribe: "Judá",
    sortOrder: 934,
    generation: 29,
    citations: [c("Rut", 1, 1, 5), c("Rut", 4, 5), c("Rut", 4, 9, 10)],
  },
  {
    id: "quelion",
    name: "Quelión",
    altNames: ["Chilion", "Kilion"],
    gender: "male",
    title: "Hijo de Elimelec y Noemí",
    description:
      "Hermano de Mahlón. Se casó con Orfa, la moabita, y murió en Moab sin hijos. Orfa se despidió de Noemí, mientras Rut decidió quedarse con ella.",
    father: "elimelec",
    mother: "noemi",
    spouses: ["orfa"],
    tribe: "Judá",
    sortOrder: 935,
    generation: 29,
    citations: [c("Rut", 1, 1, 5), c("Rut", 1, 14, 15)],
  },
  {
    id: "orfa",
    name: "Orfa",
    altNames: ["Orpah"],
    gender: "female",
    title: "Nuera moabita de Noemí",
    description:
      "Esposa de Quelión. Ante la insistencia de Noemí para que volviera a su pueblo, lloró, la besó y se fue; su cuñada Rut, en cambio, se quedó con su suegra.",
    spouses: ["quelion"],
    sortOrder: 936,
    generation: 29,
    tags: ["mujer"],
    citations: [c("Rut", 1, 1, 5), c("Rut", 1, 8, 15)],
  },
];
