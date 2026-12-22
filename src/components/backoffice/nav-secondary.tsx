import * as React from "react"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAccess } from "@/hooks/use-access"
import { SettingsDialog } from "./settings/settings-dialog"

export function NavSecondary({
  items,
  ...props
}: {
  items: {
    title: string
    url: string
    icon: React.ReactNode
    accessKey?: string
    roles?: readonly string[]
  }[]
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const { canAccess } = useAccess()

  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items
            .filter(
              (item) =>
                canAccess("settings:apparence") ||
                canAccess("settings:documents") ||
                canAccess("settings:prompt") ||
                canAccess("settings:env") ||
                canAccess("settings:quota") ||
                canAccess("settings:acces")
            )
            .map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  onClick={() => setSettingsOpen(true)}
                >
                  {item.icon}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
        </SidebarMenu>
      </SidebarGroupContent>

      {settingsOpen && (
        <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      )}
    </SidebarGroup>
  )
}
