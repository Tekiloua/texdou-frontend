import * as React from "react"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuthStore } from "@/store/useAuthStore"
import { SettingsDialog } from "./settings/settings-dialog"

export function NavSecondary({
  items,
  ...props
}: {
  items: {
    title: string
    url: string
    icon: React.ReactNode
    roles?: readonly string[]
  }[]
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const { user } = useAuthStore()
  const role = user?.role || "unknown"

  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items
            .filter((item) => item.roles?.includes(role))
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

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </SidebarGroup>
  )
}
