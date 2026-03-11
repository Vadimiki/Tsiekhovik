import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Menu, Settings, MessageCircle, User } from "lucide-react";
import { PushNotificationManager } from "@/components/PushNotificationManager";
import { OfflineIndicator } from "@/components/NetworkStatus";

interface HeaderProps {
  onChatOpen: () => void;
  onMenuToggle: () => void;
}

export function Header({ onChatOpen, onMenuToggle }: HeaderProps) {
  const [location] = useLocation();

  return (
    <header 
      className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="flex h-16 items-center justify-between px-4 md:px-6 gap-4">
        <div className="flex items-center gap-3">
          {/* Category Sidebar Toggle */}
          <Button
            size="icon"
            variant="ghost"
            onClick={onMenuToggle}
            data-testid="button-menu-toggle"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link href="/" data-testid="link-home">
            <div className="flex items-center gap-3 hover-elevate active-elevate-2 rounded-md px-2 py-1">
              <img src="/logo.png" alt="ЦЕХОВИК" className="h-[51px] w-auto" />
              <span className="hidden sm:block text-xl font-bold tracking-tight">ЦЕХОВИК</span>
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
          <Link href="/contacts">
            <Button
              variant={location === "/contacts" ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-contacts"
            >
              Контакты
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
          <Link href="/listings">
            <Button
              variant={location.startsWith("/listings") || location.startsWith("/create-listing") || location.startsWith("/my-listings") ? "secondary" : "ghost"}
              size="sm"
              data-testid="link-listings"
            >
              Объявления
            </Button>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <OfflineIndicator />
          <Button
            onClick={onChatOpen}
            variant="outline"
            className="relative animate-pulse-green gap-2"
            data-testid="button-chat-open"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="hidden md:inline">Задать вопрос</span>
          </Button>
          <PushNotificationManager />
          <Link href="/profile">
            <Button
              size="icon"
              variant="ghost"
              data-testid="link-profile"
            >
              <User className="h-5 w-5" />
            </Button>
          </Link>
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
