import { bounded } from './runtime/loading';
import { routeLocation } from './runtime/location';
import { ErrorBoundary, RecoveryScreen } from './runtime/ErrorBoundary';
import { recoverableLazy } from './runtime/recoverableLazy';
import PageMetadata from './site/PageMetadata';
import { phoneTransition, prepareMobileTransition } from './transition/mobilePlayback';
import FallbackTransition from './transition/FallbackTransition';
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useRef, useLayoutEffect, useEffect, lazy, Suspense, useCallback, startTransition } from "react";

/** Runs only when the destination and its lazy page have committed inside Suspense. */
function RouteReady({ route, onReady }: { route: string; onReady: (route: string) => void }) {
  useLayoutEffect(() => onReady(route), [route, onReady]);
  return null;
}

const Homepage = recoverableLazy(() => import("./home/Home"));
const Registration = recoverableLazy(() => import("./pages/registration/RegistrationComingSoon"));
const PhonePageTransition = lazy(() => import("./transition/MobileTransition").catch(() => ({ default: FallbackTransition })));
const DesktopPageTransition = lazy(() => import("./transition/FireDragonTransition").catch(() => ({ default: FallbackTransition })));
const AboutUs = recoverableLazy(() => import("./pages/aboutus/AboutUs"));
const Contact = recoverableLazy(() => import("./pages/contact/ContactPage"));
const NotFound = recoverableLazy(() => import("./pages/comingSoon/ComingSoon"));

import useCanonicalUrl from "./UseCanonicalUrl";

const Events = recoverableLazy(() => import("./events/EventsHub"));
const EngineeringPage = recoverableLazy(() => import("./EngineeringDepartmentsPage"));
const SciencePage = recoverableLazy(() => import("./ScienceDepartmentsPage"));
const ManagementPage = recoverableLazy(() => import("./ManagementDepartmentsPage"));
const ArtsCommercePage = recoverableLazy(() => import("./ArtsCommerceDepartmentsPage"));
const LawPage = recoverableLazy(() => import("./LawDepartmentsPage"));

const routeImports = {
  home: () => import("./home/Home"),
  aboutus: () => import("./pages/aboutus/AboutUs"),
  contact: () => import("./pages/contact/ContactPage"),
  comingSoon: () => import("./pages/comingSoon/ComingSoon"),
  events: () => import("./events/EventsHub"),
  register: () => import("./pages/registration/RegistrationComingSoon"),
  brochure: () => import("./pages/brochure/Brochure"),
  sponsors: () => import("./pages/sponsers/Sponers"),
  mediaPartners: () => import("./pages/mediaPartners/MediaPartners"),
  gallery: () => import("./pages/gallery/Gallery"),
  schools: () => import("./events/EventsHub"),
  "school-of-engineering": () => import("./EngineeringDepartmentsPage"),
  "school-of-science": () => import("./ScienceDepartmentsPage"),
  "school-of-management": () => import("./ManagementDepartmentsPage"),
  "school-of-arts-and-commerce": () => import("./ArtsCommerceDepartmentsPage"),
  "school-of-law": () => import("./LawDepartmentsPage"),
};

const routeCache = new Map<string, Promise<unknown>>();
function preloadRoute(path: string) {
  const cleanPath = routeLocation(path, import.meta.env.BASE_URL).pathname.slice(1);
  const key = (cleanPath || 'home') as keyof typeof routeImports;
  if (!(key in routeImports)) return Promise.resolve();
  if (!routeCache.has(key)) routeCache.set(key, bounded<unknown>(routeImports[key](), 20000).catch(error => {routeCache.delete(key); throw error}));
  return routeCache.get(key)!;
}

import { navContext } from "./navigationContext";

const Brochure = recoverableLazy(() => import("./pages/brochure/Brochure"));
const Sponsors = recoverableLazy(() => import("./pages/sponsers/Sponers"));
const MediaPatners = recoverableLazy(() => import("./pages/mediaPartners/MediaPartners"));
const Gallery = recoverableLazy(() => import("./pages/gallery/Gallery"));

const pageList = [
  "home",
  "register",
  "events",
  "aboutus",
  "contact",
  "brochure",
  "sponsors",
  "mediaPartners",
  // "gallery", // ponytail: parked until event photos/videos arrive; uncomment here + nav.ts + sitemap.xml
  "schools",
  "school-of-engineering",
  "school-of-science",
  "school-of-management",
  "school-of-arts-and-commerce",
  "school-of-law",
];

export default function App() {

  useCanonicalUrl();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // The initial Home intro has no navigation intent yet; Home prewarms on Enter.
    if (!phoneTransition() || location.pathname === '/') return;
    const timer = setTimeout(() => { void import('./transition/MobileTransition').catch(() => {}); void prepareMobileTransition().catch(() => {}); }, 1200);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const rawPath = routeLocation(location.pathname).pathname.slice(1);
  const currentPage = rawPath === ""
      ? "home"
      : pageList.includes(rawPath)
      ? rawPath
      : "notFound";

  type Transaction = { id: number; mobile: boolean; phase: 'closing' | 'waiting' | 'opening'; fallback: boolean; ready: boolean };
  const [tx, setTx] = useState<Transaction | null>(null);
  const active = useRef<Transaction | null>(null);
  const [routeError, setRouteError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const navigationRequest = useRef(0), nextRoute = useRef<string | null>(null), handingOff = useRef(false);
  const failedTarget = useRef('/'), decoration = useRef<Promise<boolean>>(Promise.resolve(true));
  const isPreloading = false;
  const PageTransition = tx?.mobile ? PhonePageTransition : DesktopPageTransition;
  const clearNavigation = useCallback(() => {
    controller.current?.abort(); controller.current = null;
    active.current = null; nextRoute.current = null; handingOff.current = false; setTx(null);
  }, []);
  const change = useCallback((id: number, patch: Partial<Transaction>) => {
    if (active.current?.id !== id) return;
    active.current = { ...active.current, ...patch }; setTx(active.current);
  }, []);
  const fail = useCallback((id: number) => {
    if (navigationRequest.current !== id) return;
    clearNavigation(); setRouteError(true);
  }, [clearNavigation]);
  const revealDestination = useCallback((route: string) => {
    if (handingOff.current && route === nextRoute.current) clearNavigation();
  }, [clearNavigation]);
  const handleDoorsClosed = useCallback(async (id: number) => {
    const target = nextRoute.current, signal = controller.current?.signal;
    if (!target || active.current?.id !== id || active.current.phase !== 'closing') return;
    change(id, { phase: 'waiting' });
    try {
      await bounded(preloadRoute(target), 20000, signal);
      const prepared = await decoration.current;
      if (signal?.aborted || active.current?.id !== id) return;
      change(id, { phase: 'opening', ready: true, fallback: active.current.fallback || !prepared });
    } catch { if (!signal?.aborted) fail(id); }
  }, [change, fail]);
  const handleDoorsOpened = useCallback((id: number) => {
    const target = nextRoute.current;
    if (active.current?.id !== id || !active.current.ready || !target || handingOff.current) return;
    handingOff.current = true; navigate(target, { state: { startAnimation: true } });
  }, [navigate]);
  const goToPage = (path: string, { transition = false }: { transition?: boolean } = {}) => {
    const target = routeLocation(path, import.meta.env.BASE_URL);
    const current = routeLocation(location.pathname + location.search + location.hash);
    const id = ++navigationRequest.current;
    clearNavigation(); setRouteError(false); failedTarget.current = target.href;
    if (current.pathname === target.pathname) {
      if (current.href !== target.href || location.pathname !== target.pathname) navigate(target.href);
      return;
    }
    const request = new AbortController(); controller.current = request;
    if (!transition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void bounded(preloadRoute(target.href), 20000, request.signal).then(() => {
        if (id === navigationRequest.current && !request.signal.aborted) startTransition(() => navigate(target.href, { state: { startAnimation: true } }));
      }).catch(() => { if (!request.signal.aborted) fail(id); });
      return;
    }
    const mobile = phoneTransition();
    nextRoute.current = target.href;
    active.current = { id, mobile, phase: 'closing', fallback: false, ready: false }; setTx(active.current);
    void preloadRoute(target.href).catch(() => {});
    const assets = mobile ? prepareMobileTransition() : import('./dragon/dragon3d').then(({ prepareDragon }) => prepareDragon());
    decoration.current = bounded<unknown>(assets, 2500, request.signal).then(() => true, () => false);
  };
  useEffect(() => {
    if (!tx) return;
    const timer = setTimeout(() => {
      if (tx.phase === 'closing') { change(tx.id, { fallback: true }); void handleDoorsClosed(tx.id); }
      else if (tx.phase === 'opening') handleDoorsOpened(tx.id);
      else fail(tx.id);
    }, tx.phase === 'closing' ? 4000 : tx.phase === 'opening' ? 6000 : 23000);
    return () => clearTimeout(timer);
  }, [tx, change, handleDoorsClosed, handleDoorsOpened, fail]);
  useLayoutEffect(() => {
    const href = routeLocation(location.pathname + location.search + location.hash).href;
    if (!(handingOff.current && nextRoute.current === href)) { ++navigationRequest.current; clearNavigation(); }
    setRouteError(false);
    if (!location.hash) { window.scrollTo(0, 0); return; }
    const frame = requestAnimationFrame(() => {
      try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch { /* Invalid escaped hashes must not break routing. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.pathname, location.search, location.hash, clearNavigation]);
  useEffect(() => () => { controller.current?.abort(); }, []);

  return (
    <navContext.Provider value={{ goToPage, preloadPage: path => {void preloadRoute(path).catch(() => {})} }}>
      {routeError && <div className="route-recovery"><RecoveryScreen onRetry={() => window.location.assign(import.meta.env.BASE_URL.replace(/\/$/, '') + failedTarget.current)} /></div>}
      {tx && <ErrorBoundary key={tx.id} fallback={<FallbackTransition phase={tx.phase} onClosed={() => void handleDoorsClosed(tx.id)} onOpened={() => handleDoorsOpened(tx.id)} />}>
        <Suspense fallback={<div className="page-loading transition-fallback" role="status">Loading…</div>}>
          {tx.fallback ? <FallbackTransition phase={tx.phase} onClosed={() => void handleDoorsClosed(tx.id)} onOpened={() => handleDoorsOpened(tx.id)} /> : <PageTransition
            phase={tx.phase} onFailure={() => change(tx.id, { fallback: true })} onClosed={() => void handleDoorsClosed(tx.id)} onOpened={() => handleDoorsOpened(tx.id)} percentageLoaded={tx.ready ? 100 : 0} targetPageRef={nextRoute} />}
        </Suspense>
      </ErrorBoundary>}
      <ErrorBoundary resetKey={location.key} onError={clearNavigation}>
      <Suspense fallback={<PageMetadata><title>SUPRAGNA2K27</title><div className="page-loading" role="status">Loading…</div></PageMetadata>}>
      <h1 style={{ display: "none" }}>SUPRAGNA2K27</h1>

      {!isPreloading && currentPage === "home" && (
        <Homepage />
      )}

      {!isPreloading && currentPage === "register" && <Registration />}

      {!isPreloading && currentPage === "events" && <Events />}

      {!isPreloading && currentPage === "schools" && <Events />}

      {!isPreloading && currentPage === "school-of-engineering" && (
        <EngineeringPage
          onNavigateHome={() => goToPage("/")}
          onNavigateSchools={() => goToPage("/schools")}
          onNavigateSchool={(id) =>
            goToPage(
              id === "arts-commerce"
                ? "/school-of-arts-and-commerce"
                : `/school-of-${id}`
            )
          }
          onBackToSchools={() => goToPage("/schools")}
          onOpenRegister={() => goToPage("/register?school=engineering")}
          onSelectEvent={(evt, dept) =>
            goToPage(`/register?school=engineering&dept=${dept.id}&event=${evt.id}`)
          }
        />
      )}

      {!isPreloading && currentPage === "school-of-science" && (
        <SciencePage
          onNavigateHome={() => goToPage("/")}
          onNavigateSchools={() => goToPage("/schools")}
          onNavigateSchool={(id) =>
            goToPage(
              id === "arts-commerce"
                ? "/school-of-arts-and-commerce"
                : `/school-of-${id}`
            )
          }
          onBackToSchools={() => goToPage("/schools")}
          onOpenRegister={() => goToPage("/register?school=science")}
          onSelectEvent={(evt, dept) =>
            goToPage(`/register?school=science&dept=${dept.id}&event=${evt.id}`)
          }
        />
      )}

      {!isPreloading && currentPage === "school-of-management" && (
        <ManagementPage
          onNavigateHome={() => goToPage("/")}
          onNavigateSchools={() => goToPage("/schools")}
          onNavigateSchool={(id) =>
            goToPage(
              id === "arts-commerce"
                ? "/school-of-arts-and-commerce"
                : `/school-of-${id}`
            )
          }
          onBackToSchools={() => goToPage("/schools")}
          onOpenRegister={() => goToPage("/register?school=management")}
          onSelectEvent={(evt, dept) =>
            goToPage(`/register?school=management&dept=${dept.id}&event=${evt.id}`)
          }
        />
      )}

      {!isPreloading && currentPage === "school-of-arts-and-commerce" && (
        <ArtsCommercePage
          onNavigateHome={() => goToPage("/")}
          onNavigateSchools={() => goToPage("/schools")}
          onNavigateSchool={(id) =>
            goToPage(
              id === "arts-commerce"
                ? "/school-of-arts-and-commerce"
                : `/school-of-${id}`
            )
          }
          onBackToSchools={() => goToPage("/schools")}
          onOpenRegister={() => goToPage("/register?school=arts-commerce")}
          onSelectEvent={(evt, dept) =>
            goToPage(`/register?school=arts-commerce&dept=${dept.id}&event=${evt.id}`)
          }
        />
      )}

      {!isPreloading && currentPage === "school-of-law" && (
        <LawPage
          onNavigateHome={() => goToPage("/")}
          onNavigateSchools={() => goToPage("/schools")}
          onNavigateSchool={(id) =>
            goToPage(
              id === "arts-commerce"
                ? "/school-of-arts-and-commerce"
                : `/school-of-${id}`
            )
          }
          onBackToSchools={() => goToPage("/schools")}
          onOpenRegister={() => goToPage("/register?school=law")}
          onSelectEvent={(evt, dept) =>
            goToPage(`/register?school=law&dept=${dept.id}&event=${evt.id}`)
          }
        />
      )}

      {!isPreloading && currentPage === "aboutus" && <AboutUs />}
      {!isPreloading && currentPage === "contact" && <Contact />}
      {!isPreloading && currentPage === "brochure" && <Brochure />}
      {!isPreloading && currentPage === "gallery" && <Gallery />}
      {!isPreloading && currentPage === "notFound" && <NotFound />}
      {!isPreloading && currentPage === "sponsors" && <Sponsors />}
      {!isPreloading && currentPage === "mediaPartners" && <MediaPatners />}
      <RouteReady route={routeLocation(location.pathname + location.search + location.hash).href} onReady={revealDestination} />
    </Suspense></ErrorBoundary>
    </navContext.Provider>
  );
}
