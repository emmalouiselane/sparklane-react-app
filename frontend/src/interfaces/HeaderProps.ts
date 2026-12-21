export interface HeaderProps {
  error: string | null;
  activeModuleLabel: string;
  isMobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onGoHome: () => void;
}
