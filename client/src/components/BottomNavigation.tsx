import { Link, useLocation } from "wouter";
import { Home, Newspaper, Phone, MessageSquare, Wrench } from "lucide-react";

export function BottomNavigation() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Home, label: "Каталог", testId: "bottom-nav-catalog" },
    { href: "/news", icon: Newspaper, label: "Новости", testId: "bottom-nav-news" },
    { href: "/services", icon: Wrench, label: "Услуги", testId: "bottom-nav-services" },
    { href: "/contacts", icon: Phone, label: "Контакты", testId: "bottom-nav-contacts" },
    { href: "/forum", icon: MessageSquare, label: "Форум", testId: "bottom-nav-forum" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background md:hidden">
      <div className="grid grid-cols-5 h-16">
        {navItems.map(({ href, icon: Icon, label, testId }) => (
          <Link key={href} href={href}>
            <button
              className={`
                flex flex-col items-center justify-center w-full h-full gap-1
                transition-colors
                ${
                  isActive(href)
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }
              `}
              data-testid={testId}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs font-medium">{label}</span>
            </button>
          </Link>
        ))}
      </div>
    </nav>
  );
}
