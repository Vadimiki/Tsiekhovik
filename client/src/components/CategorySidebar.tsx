import { useQuery } from "@tanstack/react-query";
import { type Category } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { X, ChevronRight } from "lucide-react";
import { useLocation } from "wouter";

interface CategorySidebarProps {
  selectedCategoryId: string | null;
  onCategorySelect: (categoryId: string | null) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function CategorySidebar({
  selectedCategoryId,
  onCategorySelect,
  isOpen,
  onClose,
}: CategorySidebarProps) {
  const [, setLocation] = useLocation();
  const { data: allCategories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Filter out hidden categories for public view
  const visibleCategories = allCategories.filter((cat) => !cat.isHidden);

  // Build hierarchical structure
  const rootCategories = visibleCategories.filter((cat) => !cat.parentId);
  
  const getChildren = (parentId: string) => {
    return visibleCategories.filter((cat) => cat.parentId === parentId);
  };

  const handleCategorySelect = (categoryId: string | null, hasChildren: boolean = false) => {
    setLocation("/");
    onCategorySelect(categoryId);
    // Only auto-close mobile sidebar if category has no children (leaf category)
    if (!hasChildren) {
      onClose();
    }
  };

  const renderCategory = (category: Category, level: number = 0) => {
    const children = getChildren(category.id);
    const hasChildren = children.length > 0;
    const isSelected = selectedCategoryId === category.id;

    if (hasChildren) {
      return (
        <AccordionItem key={category.id} value={category.id} className="border-0">
          <AccordionTrigger
            className={`w-full py-3 px-4 text-sm rounded-md flex items-center justify-between mb-1 steel-button-3d ${isSelected ? 'steel-selected' : ''}`}
            data-testid={`accordion-category-${category.slug}`}
            onClick={(e) => {
              // Allow accordion to expand, but also select category
              if (e.currentTarget === e.target || e.currentTarget.contains(e.target as Node)) {
                setTimeout(() => {
                  handleCategorySelect(category.id, true); // true indicates this category has children
                }, 50);
              }
            }}
          >
            <span className="text-left font-medium whitespace-normal break-words flex-1">{category.name}</span>
          </AccordionTrigger>
          <AccordionContent className="pl-4 pt-1 pb-0">
            {children.map((child) => renderCategory(child, level + 1))}
          </AccordionContent>
        </AccordionItem>
      );
    }

    return (
      <button
        key={category.id}
        className={`w-full text-left py-3 px-4 mb-1 rounded-md steel-button-3d ${isSelected ? 'steel-selected' : ''}`}
        onClick={() => {
          handleCategorySelect(category.id, false); // false indicates this is a leaf category (no children)
        }}
        data-testid={`button-category-${category.slug}`}
      >
        <span className="text-sm whitespace-normal break-words block">{category.name}</span>
      </button>
    );
  };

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
          fixed md:sticky top-16 left-0 z-[60] h-[calc(100vh-4rem)] w-72 
          border-r border-border bg-card transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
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
            <button
              className={`w-full text-left py-3 px-4 mb-2 rounded-md steel-button-3d ${selectedCategoryId === null ? 'steel-selected' : ''}`}
              onClick={() => {
                handleCategorySelect(null, false); // "All categories" should always close the sidebar
              }}
              data-testid="button-category-all"
            >
              <span className="text-sm font-medium block">Все категории</span>
            </button>

            {isLoading ? (
              <div className="text-sm text-muted-foreground p-3">Загрузка категорий...</div>
            ) : (
              <Accordion type="multiple" className="space-y-1">
                {rootCategories.map((category) => renderCategory(category))}
              </Accordion>
            )}
          </div>
        </ScrollArea>
      </aside>
    </>
  );
}
