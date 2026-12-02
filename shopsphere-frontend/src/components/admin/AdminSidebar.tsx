//  import { useLocation } from 'react-router-dom';
//  import {
//    LayoutDashboard,
//    Package,
//    ShoppingCart,
//    Users,
//    MessageSquare,
//    Image,
//    Ticket,
//    Bell,
//    CreditCard,
//    Settings,
//    FolderTree,
//    BarChart3,
//    LogOut,
//  } from 'lucide-react';
//  import { NavLink } from '@/components/NavLink';
//  import {
//    Sidebar,
//    SidebarContent,
//    SidebarGroup,
//    SidebarGroupContent,
//    SidebarGroupLabel,
//    SidebarMenu,
//    SidebarMenuButton,
//    SidebarMenuItem,
//    SidebarHeader,
//    SidebarFooter,
//    useSidebar,
//  } from '@/components/ui/sidebar';
//  import { useAuth } from '@/features/auth/auth.hooks';
//  import { Button } from '@/components/ui/button';

//  const mainNavItems = [
//    { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
//    { title: 'Products', url: '/admin/products', icon: Package },
//    { title: 'Orders', url: '/admin/orders', icon: ShoppingCart },
//    { title: 'Customers', url: '/admin/customers', icon: Users },
//  ];

//  const contentNavItems = [
//    { title: 'Categories', url: '/admin/categories', icon: FolderTree },
//    { title: 'Banners', url: '/admin/banners', icon: Image },
//    { title: 'Coupons', url: '/admin/coupons', icon: Ticket },
//  ];

//  const supportNavItems = [
//    { title: 'Complaints', url: '/admin/complaints', icon: MessageSquare },
//    { title: 'Notifications', url: '/admin/notifications', icon: Bell },
//  ];

//  const financeNavItems = [
//    { title: 'Payments', url: '/admin/payments', icon: CreditCard },
//    { title: 'Reports', url: '/admin/reports', icon: BarChart3 },
//  ];

//  const settingsNavItems = [
//    { title: 'Settings', url: '/admin/settings', icon: Settings },
//  ];

//  export function AdminSidebar() {
//    const { state } = useSidebar();
//    const collapsed = state === 'collapsed';
//    const location = useLocation();
//    const { logout } = useAuth();

//    const isActive = (path: string) => {
//      if (path === '/admin') {
//        return location.pathname === '/admin';
//      }
//      return location.pathname.startsWith(path);
//    };

//    const renderNavGroup = (
//      label: string,
//     items: typeof mainNavItems
//    ) => (
//     <SidebarGroup>
//        {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
//        <SidebarGroupContent>
//          <SidebarMenu>
//            {items.map((item) => (
//              <SidebarMenuItem key={item.title}>
//                <SidebarMenuButton asChild isActive={isActive(item.url)}>
//                  <NavLink
//                    to={item.url}
//                    end={item.url === '/admin'}
//                    className="flex items-center gap-3"
//                    activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
//                  >
//                    <item.icon className="h-4 w-4 shrink-0" />
//                    {!collapsed && <span>{item.title}</span>}
//                  </NavLink>
//                </SidebarMenuButton>
//              </SidebarMenuItem>
//            ))}
//          </SidebarMenu>
//        </SidebarGroupContent>
//      </SidebarGroup>
//    );

//    return (
//      <Sidebar collapsible="icon">
//        <SidebarHeader className="border-b border-sidebar-border px-4 py-3">
//          <div className="flex items-center gap-2">
//            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
//              <Package className="h-4 w-4" />
//            </div>
//            {!collapsed && (
//              <span className="font-semibold text-sidebar-foreground">Admin Panel</span>
//            )}
//          </div>
//        </SidebarHeader>

//        <SidebarContent className="px-2">
//          {renderNavGroup('Main', mainNavItems)}
//          {renderNavGroup('Content', contentNavItems)}
//          {renderNavGroup('Support', supportNavItems)}
//          {renderNavGroup('Finance', financeNavItems)}
//          {renderNavGroup('System', settingsNavItems)}
//        </SidebarContent>

//        <SidebarFooter className="border-t border-sidebar-border p-2">
//          <Button
//            variant="ghost"
//            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
//            onClick={() => logout()}
//          >
//            <LogOut className="h-4 w-4" />
//            {!collapsed && <span>Logout</span>}
//          </Button>
//        </SidebarFooter>
//      </Sidebar>
//    );
//  }

import { useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  MessageSquare,
  Image,
  Ticket,
  Bell,
  CreditCard,
  Settings,
  User,
  FolderTree,
  BarChart3,
  Loader2,
  LogOut,
  HelpingHand,
  HelpCircleIcon,
  ShieldCheck,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useLogout } from "@/features/auth/auth.hooks";
import { Button } from "@/components/ui/button";
import { title } from "process";

const mainNavItems = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Categories", url: "/admin/categories", icon: FolderTree },
  { title: "Products", url: "/admin/products", icon: Package },
  { title: "Orders", url: "/admin/orders", icon: ShoppingCart },
  { title: "Payments", url: "/admin/payments", icon: CreditCard },
  { title: "Reports", url: "/admin/reports", icon: BarChart3 },
  { title: "Customers", url: "/admin/customers", icon: Users },
  { title: "Reviews", url: "/admin/reviews", icon: ShieldCheck },
  { title: "Support", url: "/admin/chat", icon: MessageSquare },
];

const contentNavItems = [
  { title: "Categories", url: "/admin/categories", icon: FolderTree },
  { title: "Banners", url: "/admin/banners", icon: Image },
  { title: "Coupons", url: "/admin/coupons", icon: Ticket },
];

const supportNavItems = [
  { title: "Complaints", url: "/admin/complaints", icon: MessageSquare },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
];

const financeNavItems = [];

const settingsNavItems = [
  { title: "Settings", url: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { isLoggingOut, logout } = useLogout();

  const isActive = (path: string) => {
    if (path === "/admin") {
      return location.pathname === "/admin";
    }
    return location.pathname.startsWith(path);
  };

  const renderNavGroup = (label: string, items: typeof mainNavItems) => (
    <SidebarGroup>
      {/* {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>} */}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild isActive={isActive(item.url)}>
                <NavLink
                  to={item.url}
                  end={item.url === "/admin"}
                  className="flex items-center gap-3"
                  activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.title}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <User className="h-4 w-4" />
          </div>
          {!collapsed && (
            <span className="font-semibold text-sidebar-foreground">
              Admin Panel
            </span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {renderNavGroup("Main", mainNavItems)}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          onClick={() => void logout()}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
        >
          {isLoggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          {!collapsed && (
            <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
          )}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
