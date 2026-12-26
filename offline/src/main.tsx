import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { RouterProvider, decodeSegment, useRouter } from "./lib/router";
import { BibleProvider, useBible } from "./lib/bible";
import { AppShell, FatalError, NotFound, Splash } from "./components/shell";
import { HomePage } from "./pages/home";
import { BibleIndexPage } from "./pages/bible-index";
import { BibleChapterPage } from "./pages/bible-chapter";
import { SearchPage } from "./pages/search";
import { PeoplePage } from "./pages/people";
import { PersonPage } from "./pages/person";
import { LineagesPage } from "./pages/lineages";
import { LineagePage } from "./pages/lineage";
import { GenealogiesPage } from "./pages/genealogies";
import { ChronologyPage } from "./pages/chronology";
import { PlacesPage } from "./pages/places";
import { TreePage } from "./pages/tree";
import { KinshipPage } from "./pages/kinship";
import { PlansPage } from "./pages/plans";
import { PlanDetailPage } from "./pages/plan-detail";
import { MySpacePage } from "./pages/my-space";
import { StatsPage } from "./pages/stats";

function currentView(path: string, query: URLSearchParams) {
  const segments = path.split("/").filter(Boolean).map(decodeSegment);
  const [head, second, third] = segments;

  if (!head) return <HomePage />;

  switch (head) {
    case "biblia":
      if (!second) return <BibleIndexPage />;
      return <BibleChapterPage slug={second} chapterParam={third ?? "1"} query={query} />;
    case "buscar":
      return <SearchPage query={query} />;
    case "personajes":
      return <PeoplePage query={query} />;
    case "persona":
      if (!second) return <NotFound />;
      return <PersonPage slug={second} />;
    case "linajes":
      return <LineagesPage />;
    case "linaje":
      if (!second) return <NotFound />;
      return <LineagePage slug={second} />;
    case "genealogias":
      return <GenealogiesPage query={query} />;
    case "cronologia":
      return <ChronologyPage query={query} />;
    case "lugares":
      return <PlacesPage query={query} />;
    case "arbol":
      return <TreePage query={query} />;
    case "parentesco":
      return <KinshipPage query={query} />;
    case "planes":
      return second ? <PlanDetailPage slug={second} /> : <PlansPage />;
    case "mi-espacio":
      return <MySpacePage query={query} />;
    case "colecciones": {
      const next = new URLSearchParams(query);
      next.set("seccion", "colecciones");
      return <MySpacePage query={next} />;
    }
    case "estadisticas":
      return <StatsPage />;
    case "entrar":
    case "registro":
      return <MySpacePage query={query} />;
    default:
      return <NotFound />;
  }
}

const TITLES: Record<string, string> = {
  biblia: "Biblia",
  buscar: "Buscar",
  personajes: "Personajes",
  persona: "Personaje",
  linajes: "Linajes",
  linaje: "Linaje",
  genealogias: "Genealogías en paralelo",
  cronologia: "Cronología",
  lugares: "Lugares",
  arbol: "Árbol unificado",
  parentesco: "Parentesco",
  planes: "Planes de estudio",
  "mi-espacio": "Mi espacio",
  colecciones: "Colecciones",
  estadisticas: "Estadísticas",
};

function RoutedApp() {
  const { route } = useRouter();
  const { bible, loading, error, retry } = useBible();

  // Desplazamiento: al ancla interna si existe; si no, al inicio de la página.
  useEffect(() => {
    const anchor = route.anchor;
    if (!anchor) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    let id = anchor;
    try {
      id = decodeURIComponent(anchor);
    } catch {
      /* se usa tal cual */
    }
    const timer = window.setTimeout(() => {
      const element = document.getElementById(id);
      if (element) element.scrollIntoView({ behavior: "auto", block: "start" });
      else window.scrollTo({ top: 0, behavior: "auto" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [route.full]);

  useEffect(() => {
    const head = route.path.split("/").filter(Boolean)[0] ?? "";
    const label = TITLES[head] ?? "Inicio";
    document.title = head ? `${label} · Toledot` : "Toledot — Genealogías de la Biblia";
  }, [route.path]);

  if (loading && !bible) return <Splash />;
  if (error && !bible) return <FatalError message={error} onRetry={retry} />;
  if (!bible) return <Splash />;

  return (
    <AppShell>
      <div key={route.path} className="animate-none">
        {currentView(route.path, route.query)}
      </div>
    </AppShell>
  );
}

function Root() {
  return (
    <RouterProvider>
      <BibleProvider>
        <RoutedApp />
      </BibleProvider>
    </RouterProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
