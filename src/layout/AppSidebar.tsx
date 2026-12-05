"use client";
import React, { useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "@/providers/auth-provider";
import {
  BoxCubeIcon,
  CalenderIcon,
  DocsIcon,
  GridIcon,
  GroupIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  PlugInIcon,
  TableIcon,
  TimeIcon,
  UserCircleIcon,
} from "../icons/index";

export type MenuKey =
  | "dashboard"
  | "employees"
  | "positions"
  | "badges"
  | "businessCards"
  | "attendance"
  | "scan"
  | "missions"
  | "leaves"
  | "stock"
  | "deliveries"
  | "recipients"
  | "meetings"
  | "minutes"
  | "users"
  | "settings"
  | "contentKeyFigures"
  | "contentAttributions"
  | "contentPages"
  | "contentOrgUnits"
  | "contentTeamMembers"
  | "contentPartners"
  | "contentArticles"
  | "contentProjects"
  | "contentDocuments"
  | "contentMediaItems"
  | "contentContactSubmissions";

type NavItem = {
  key: MenuKey;
  name: string;
  icon: React.ReactNode;
  path: string;
  adminOnly?: boolean;
};

const navItems: NavItem[] = [
  { key: "dashboard", icon: <GridIcon />, name: "Tableau de bord", path: "/dashboard" },
  { key: "employees", icon: <UserCircleIcon />, name: "Employés", path: "/employees" },
  { key: "positions", icon: <ListIcon />, name: "Postes et fonctions", path: "/positions" },
  { key: "badges", icon: <BoxCubeIcon />, name: "Badges", path: "/badges" },
  { key: "businessCards", icon: <PageIcon />, name: "Cartes de visite", path: "/business-cards" },
  { key: "attendance", icon: <TableIcon />, name: "Pointage", path: "/attendance" },
  { key: "scan", icon: <TimeIcon />, name: "Scanner un badge", path: "/attendance/scan" },
  { key: "missions", icon: <CalenderIcon />, name: "Missions", path: "/missions", adminOnly: true },
  { key: "leaves", icon: <CalenderIcon />, name: "Congés", path: "/leaves", adminOnly: true },
  { key: "stock", icon: <BoxCubeIcon />, name: "Stocks", path: "/stock", adminOnly: true },
  { key: "deliveries", icon: <BoxCubeIcon />, name: "Livraisons", path: "/deliveries", adminOnly: true },
  { key: "recipients", icon: <GroupIcon />, name: "Destinataires (écoles/DPE/DCE)", path: "/recipients", adminOnly: true },
  { key: "meetings", icon: <GroupIcon />, name: "Réunions", path: "/meetings", adminOnly: true },
  { key: "minutes", icon: <DocsIcon />, name: "Procès-verbaux", path: "/minutes", adminOnly: true },
  { key: "users", icon: <PlugInIcon />, name: "Utilisateurs", path: "/users", adminOnly: true },
  { key: "settings", icon: <DocsIcon />, name: "Paramètres", path: "/settings", adminOnly: true },
];

// Contenu du site vitrine public (voir module backend "content") — regroupé sous sa propre
// section "Site web" car la liste principale ci-dessus devient trop longue sinon.
const contentNavItems: NavItem[] = [
  { key: "contentKeyFigures", icon: <TableIcon />, name: "Chiffres clés", path: "/content/key-figures", adminOnly: true },
  { key: "contentAttributions", icon: <DocsIcon />, name: "Missions et attributions", path: "/content/attributions", adminOnly: true },
  { key: "contentPages", icon: <PageIcon />, name: "Contenu des pages", path: "/content/pages", adminOnly: true },
  { key: "contentOrgUnits", icon: <GroupIcon />, name: "Organisation", path: "/content/org-units", adminOnly: true },
  { key: "contentTeamMembers", icon: <UserCircleIcon />, name: "Équipe", path: "/content/team-members", adminOnly: true },
  { key: "contentPartners", icon: <BoxCubeIcon />, name: "Partenaires", path: "/content/partners", adminOnly: true },
  { key: "contentArticles", icon: <DocsIcon />, name: "Actualités", path: "/content/articles", adminOnly: true },
  { key: "contentProjects", icon: <ListIcon />, name: "Projets et réalisations", path: "/content/projects", adminOnly: true },
  { key: "contentDocuments", icon: <DocsIcon />, name: "Documentation", path: "/content/documents", adminOnly: true },
  { key: "contentMediaItems", icon: <PageIcon />, name: "Galerie multimédia", path: "/content/media-items", adminOnly: true },
  { key: "contentContactSubmissions", icon: <GroupIcon />, name: "Messages reçus", path: "/content/contact-submissions", adminOnly: true },
];

// Un SUPER_ADMIN ne gère aucun tenant : seule la page de gestion des services s'applique.
// `key` n'est pas exploité pour cette liste (jamais filtrée par allowedMenus, voir isPlatformView) —
// valeur réutilisée seulement pour satisfaire le typage commun avec `navItems`.
const superAdminNavItems: NavItem[] = [
  { key: "dashboard", icon: <ListIcon />, name: "Services (tenants)", path: "/super-admin/services" },
];

/** Réutilisé par la page Utilisateurs pour construire les cases à cocher d'assignation de menus. */
export const ALL_MENU_ITEMS: { key: MenuKey; label: string; adminOnly?: boolean }[] = [...navItems, ...contentNavItems].map(
  (nav) => ({
    key: nav.key,
    label: nav.name,
    adminOnly: nav.adminOnly,
  }),
);

/** Résout la clé de menu correspondant à un chemin (y compris ses sous-pages, ex. /employees/123 →
 * "employees") — utilisé par `(app)/layout.tsx` pour rediriger un utilisateur restreint qui
 * tenterait d'accéder directement (URL tapée à la main) à une page hors de ses menus assignés. */
export function resolveMenuKeyForPath(pathname: string): MenuKey | null {
  const match = [...navItems, ...contentNavItems]
    .filter((nav) => pathname === nav.path || pathname.startsWith(`${nav.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  return match?.key ?? null;
}

/** Première page accessible à un compte (ex. un vigile restreint à "Scanner un badge" doit
 * atterrir là après connexion, pas sur un tableau de bord qu'il n'a pas le droit de voir) —
 * utilisé par la page de connexion et par le garde de route de `(app)/layout.tsx`. */
export function resolveDefaultPathForUser(allowedMenus: string[] | null | undefined): string {
  if (!allowedMenus || allowedMenus.length === 0) {
    return "/dashboard";
  }
  const firstAllowed = [...navItems, ...contentNavItems].find((nav) => allowedMenus.includes(nav.key));
  return firstAllowed?.path ?? "/dashboard";
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobileSidebar } = useSidebar();
  const pathname = usePathname();
  const { user, isSuperAdmin, impersonatedTenantId } = useAuth();

  const isActive = useCallback((path: string) => path === pathname, [pathname]);
  const isPlatformView = isSuperAdmin && impersonatedTenantId == null;
  const allowedMenus = user?.allowedMenus;
  const filterVisible = (items: NavItem[]) =>
    items
      .filter((nav) => !nav.adminOnly || user?.role === "ADMIN")
      // Menus assignés par l'administrateur (voir page Utilisateurs) — ex. un compte vigile peut
      // n'avoir accès qu'à "Scanner un badge", sans voir le tableau de bord ni les effectifs.
      .filter((nav) => !allowedMenus || allowedMenus.includes(nav.key));
  const visibleNavItems = isPlatformView ? superAdminNavItems : filterVisible(navItems);
  const visibleContentNavItems = isPlatformView ? [] : filterVisible(contentNavItems);

  return (
    <aside
      className={`fixed bottom-0 top-16 flex flex-col px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 transition-all duration-300 ease-in-out z-40 border-r border-gray-200
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`py-8 flex ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/" onClick={closeMobileSidebar} className="flex flex-col">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <span className="text-[11px] uppercase tracking-wide text-gray-400">MENET-FP</span>
              <span className="text-lg font-bold text-brand-600">SIGAP</span>
            </>
          ) : (
            <span className="text-lg font-bold text-brand-600">S</span>
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? "Menu" : <HorizontaLDots />}
              </h2>
              <ul className="flex flex-col gap-4">
                {visibleNavItems.map((nav) => (
                  <li key={nav.name}>
                    <Link
                      href={nav.path}
                      onClick={closeMobileSidebar}
                      className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"}`}
                    >
                      <span className={isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}>
                        {nav.icon}
                      </span>
                      {(isExpanded || isHovered || isMobileOpen) && (
                        <span className="menu-item-text">{nav.name}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {visibleContentNavItems.length > 0 ? (
              <div>
                <h2
                  className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                    !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? "Site web" : <HorizontaLDots />}
                </h2>
                <ul className="flex flex-col gap-4">
                  {visibleContentNavItems.map((nav) => (
                    <li key={nav.name}>
                      <Link
                        href={nav.path}
                        onClick={closeMobileSidebar}
                        className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"}`}
                      >
                        <span className={isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}>
                          {nav.icon}
                        </span>
                        {(isExpanded || isHovered || isMobileOpen) && (
                          <span className="menu-item-text">{nav.name}</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
