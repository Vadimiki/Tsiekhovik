import { categories } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X } from "lucide-react";

interface CategorySidebarProps {
  selectedCategory: string | null;
  onCategorySelect: (category: string | null) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function CategorySidebar({
  selectedCategory,
  onCategorySelect,
  isOpen,
  onClose,
}: CategorySidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/80 md:hidden"
          onClick={onClose}
          data-testid="overlay-sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-72 
          border-r border-border bg-card transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
        data-testid="sidebar-categories"
      >
        <div className="flex items-center justify-between p-4 border-b border-card-border md:hidden">
          <h2 className="text-lg font-semibold">Категории</h2>
          <Button
            size="icon"
            variant="ghost"
            onClick={onClose}
            data-testid="button-sidebar-close"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <ScrollArea className="h-full pb-4">
          <div className="p-4 space-y-1">
            <Button
              variant={selectedCategory === null ? "secondary" : "ghost"}
              className="w-full justify-start text-left h-auto py-3 px-3"
              onClick={() => {
                onCategorySelect(null);
                onClose();
              }}
              data-testid="button-category-all"
            >
              <span className="text-sm font-medium whitespace-normal break-words">Все категории</span>
            </Button>

            <div className="pt-2 space-y-1">
              {categories.map((category, index) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "secondary" : "ghost"}
                  className="w-full justify-start text-left h-auto py-2.5 px-3"
                  onClick={() => {
                    onCategorySelect(category);
                    onClose();
                  }}
                  data-testid={`button-category-${index}`}
                >
                  <span className="text-sm leading-tight whitespace-normal break-words">{category}</span>
                </Button>
              ))}
            </div>
          </div>
        </ScrollArea>
      </aside>
    </>
  );
}
