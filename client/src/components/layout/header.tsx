import { useState } from "react";
import { useLocation } from "wouter";
import { Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  onMenuClick: () => void;
}

const pageNames: Record<string, string> = {
  "/": "Dashboard Executivo",
  "/companies": "Gerenciar Empresas",
  "/agents": "Agentes de Coleta",
  "/printers": "Impressoras",
  "/reports": "Relatórios",
  "/settings": "Configurações",
};

export function Header({ onMenuClick }: HeaderProps) {
  const [location] = useLocation();
  const pageName = pageNames[location] || "Dashboard";

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onMenuClick}
          className="lg:hidden text-gray-600 hover:text-gray-800"
        >
          <Menu size={20} />
        </Button>

        {/* Page Title */}
        <h1 className="text-2xl font-semibold text-gray-800">{pageName}</h1>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center text-sm text-gray-600 hover:text-gray-800">
              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                <User className="text-primary-600" size={16} />
              </div>
              <span>Admin SCI</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem>
              <User className="mr-2" size={16} />
              Perfil
            </DropdownMenuItem>
            <DropdownMenuItem>
              <LogOut className="mr-2" size={16} />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
