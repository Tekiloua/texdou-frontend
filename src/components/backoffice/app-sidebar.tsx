import * as React from "react"

import { NavMain } from "@/components/backoffice/nav-main"
import { NavSecondary } from "@/components/backoffice/nav-secondary"
import { NavUser } from "@/components/backoffice/nav-user"
import { useAuthStore } from "@/store/useAuthStore"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { SquaresFourIcon, UsersIcon, GearIcon } from "@phosphor-icons/react"
import {
  Book,
  Bot,
  Database,
  Eye,
  FolderTree,
  Gauge,
  PlusIcon,
  RotateCcwClock,
  Scale,
  Tags,
  TypeOutline,
} from "lucide-react"

type Role = "normal" | "admin" | "expert" | "expert_v2"

const ALL_ROLES: Role[] = ["normal", "admin", "expert"]
const ADMIN_EXPERT: Role[] = ["admin", "expert"]
const EXPERT_ONLY: Role[] = ["expert"]

const data = {
  navMain: [
    {
      title: "Recherche",
      url: "/douane/backoffice/apercu",
      accessKey: "page:apercu",
      icon: <Eye />,
      roles: ALL_ROLES,
    },
    {
      title: "Chatbot",
      url: "/douane/backoffice/chatbot",
      accessKey: "page:chatbot",
      icon: <Bot />,
      roles: ALL_ROLES,
    },
    {
      title: "Tous les textes",
      url: "/douane/backoffice/",
      accessKey: "page:textes",
      icon: <SquaresFourIcon />,
      roles: ALL_ROLES,
    },
    {
      title: "Ajouter",
      url: "/douane/backoffice/add-texte",
      accessKey: "page:add-texte",
      icon: <PlusIcon />,
      roles: ADMIN_EXPERT,
    },
    {
      title: "Catégories de texte",
      url: "/douane/backoffice/add-categorie",
      accessKey: "page:categories",
      icon: <FolderTree />,
      roles: ADMIN_EXPERT,
    },
    {
      title: "Statuts de texte",
      url: "/douane/backoffice/add-statut",
      accessKey: "page:statuts",
      icon: <Tags />,
      roles: ADMIN_EXPERT,
    },
    {
      title: "Thème de texte",
      url: "/douane/backoffice/add-theme",
      accessKey: "page:themes",
      icon: <TypeOutline />,
      roles: ADMIN_EXPERT,
    },
    {
      title: "Utilisateurs",
      url: "/douane/backoffice/users",
      accessKey: "page:users",
      icon: <UsersIcon />,
      // Route backend protégée par require_admin_or_expert (voir
      // user_route.py) : admin et expert y ont accès.
      roles: ADMIN_EXPERT,
    },
    {
      title: "Code des douanes",
      url: "/douane/backoffice/code-des-douanes",
      accessKey: "page:code-douanes",
      icon: <Scale />,
      roles: EXPERT_ONLY,
    },
    {
      title: "Historiques",
      url: "/douane/backoffice/historiques",
      accessKey: "page:historiques",
      icon: <RotateCcwClock />,
      roles: ADMIN_EXPERT,
    },
    {
      title: "Consommations",
      url: "/douane/backoffice/consommations",
      accessKey: "page:consommations",
      icon: <Gauge />,
      roles: EXPERT_ONLY,
    },
    {
      title: "BDD Véctorielle",
      url: "/douane/backoffice/bdd-vectorielle",
      accessKey: "page:bdd-vectorielle",
      icon: <Database />,
      roles: EXPERT_ONLY,
    },
  ],
  navSecondary: [
    {
      title: "Paramètres",
      url: "#",
      icon: <GearIcon />,
      roles: ALL_ROLES,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuthStore()
  if (!user) return <div>User manquant</div>
  return (
    <Sidebar
      collapsible="icon"
      {...props}
    >
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarGroupLabel className="mt-2 ml-2 h-auto gap-2 font-semibold text-sidebar-foreground">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Book className="size-4" />
            </span>
            <span className="text-base tracking-tight">TEXDOU</span>
          </SidebarGroupLabel>
        </SidebarMenuItem>
      </SidebarMenu>

      <SidebarContent className="border-sidebar-border">
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}