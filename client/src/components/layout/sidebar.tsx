import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ChevronDown, Building, BarChart3, Printer, FileText, Settings, Monitor } from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navigation = [
  {
    name: "Dashboard Executivo",
    href: "/",
    icon: BarChart3,
  },
  {
    name: "Empresas",
    icon: Building,
    children: [
      {
        name: "Gerenciar Empresas",
        href: "/companies",
        icon: Building,
      },
      {
        name: "Agentes",
        href: "/agents",
        icon: Monitor,
      },
    ],
  },
  {
    name: "Impressoras",
    href: "/printers",
    icon: Printer,
  },
  {
    name: "Relatórios",
    href: "/reports",
    icon: FileText,
  },
  {
    name: "Configurações",
    href: "/settings",
    icon: Settings,
  },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [location] = useLocation();
  const [expandedSections, setExpandedSections] = useState<string[]>(["Empresas"]);

  const toggleSection = (name: string) => {
    setExpandedSections(prev =>
      prev.includes(name)
        ? prev.filter(s => s !== name)
        : [...prev, name]
    );
  };

  const isActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }
    return location.startsWith(href);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-25 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-center h-16 bg-primary-700 text-white border-b border-primary-800">
          <Printer className="text-2xl mr-3" size={24} />
          <span className="text-xl font-bold">SCI</span>
        </div>

        {/* Navigation */}
        <nav className="mt-6 px-4">
          {navigation.map((item) => (
            <div key={item.name} className="mb-6">
              {item.children ? (
                // Section with children
                <div>
                  <button
                    onClick={() => toggleSection(item.name)}
                    className="flex items-center justify-between w-full px-4 py-3 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                  >
                    <div className="flex items-center">
                      <item.icon className="mr-3 w-5 h-5" />
                      {item.name}
                    </div>
                    <ChevronDown
                      className={cn(
                        "transform transition-transform duration-200",
                        expandedSections.includes(item.name) ? "rotate-180" : ""
                      )}
                      size={16}
                    />
                  </button>

                  {expandedSections.includes(item.name) && (
                    <div className="ml-8 mt-2 space-y-1">
                      {item.children.map((child) => (
                        <Link key={child.href} href={child.href}>
                          <a
                            className={cn(
                              "block px-4 py-2 text-sm rounded-md transition-colors duration-200",
                              isActive(child.href)
                                ? "bg-primary-50 text-primary-600"
                                : "text-gray-600 hover:text-gray-800"
                            )}
                            onClick={() => window.innerWidth < 1024 && onClose()}
                          >
                            <child.icon className="inline mr-2 w-4 h-4" />
                            {child.name}
                          </a>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                // Single item
                <Link href={item.href!}>
                  <a
                    className={cn(
                      "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors duration-200",
                      isActive(item.href!)
                        ? "bg-primary-50 text-primary-700 border-r-2 border-primary-600"
                        : "text-gray-700 hover:bg-gray-50"
                    )}
                    onClick={() => window.innerWidth < 1024 && onClose()}
                  >
                    <item.icon className="mr-3 w-5 h-5" />
                    {item.name}
                  </a>
                </Link>
              )}
            </div>
          ))}
        </nav>
      </div>
    </>
  );
}
