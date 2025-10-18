import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Settings, MessageCircle, Home, Newspaper, Wrench, MessageSquare } from "lucide-react";
import logoUrl from "@assets/55555_1760790614138.png";

interface HeaderProps {
  onChatOpen: () => void;
  onMenuToggle: () => void;
}

export function Header({ onChatOpen, onMenuToggle }: HeaderProps) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="flex h-16 items-center justify-between px-4 md:px-6 gap-4">
        <div className="flex items-center gap-3">
          {/* Mobile Navigation Toggle */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden"
                data-testid="button-mobile-nav-toggle"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle>Навигация</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-2 mt-6">
                <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant={location === "/" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    data-testid="mobile-link-catalog"
                  >
                    <Home className="h-5 w-5 mr-3" />
                    Каталог
                  </Button>
                </Link>
                <Link href="/news" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant={location === "/news" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    data-testid="mobile-link-news"
                  >
                    <Newspaper className="h-5 w-5 mr-3" />
                    Новости
                  </Button>
                </Link>
                <Link href="/services" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant={location === "/services" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    data-testid="mobile-link-services"
                  >
                    <Wrench className="h-5 w-5 mr-3" />
                    Услуги
                  </Button>
                </Link>
                <Link href="/forum" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant={location.startsWith("/forum") ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    data-testid="mobile-link-forum"
                  >
                    <MessageSquare className="h-5 w-5 mr-3" />
                    Форум
                  </Button>
                </Link>
              </nav>
            </SheetContent>
          </Sheet>

          {/* Category Sidebar Toggle (Desktop) */}
          <Button
            size="icon"
            variant="ghost"
            onClick={onMenuToggle}
            className="hidden md:block"
            data-testid="button-menu-toggle"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link href="/" data-testid="link-home">
            <div className="flex items-center gap-3 hover-elevate active-elevate-2 rounded-md px-2 py-1">
              <img src={logoUrl} alt="STQ" className="h-10 w-auto" />
              <span className="hidden sm:block text-xl font-bold tracking-tight">STQ</span>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          <Link href="/">
            <Button
              variant={location === "/" ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-catalog"
            >
              Каталог
            </Button>
          </Link>
          <Link href="/news">
            <Button
              variant={location === "/news" ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-news"
            >
              Новости
            </Button>
          </Link>
          <Link href="/services">
            <Button
              variant={location === "/services" ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-services"
            >
              Услуги
            </Button>
          </Link>
          <Link href="/forum">
            <Button
              variant={location.startsWith("/forum") ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-forum"
            >
              Форум
            </Button>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            onClick={onChatOpen}
            className="relative"
            data-testid="button-chat-open"
          >
            <MessageCircle className="h-5 w-5" />
          </Button>
          <Link href="/admin">
            <Button
              size="icon"
              variant="ghost"
              data-testid="link-admin"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
