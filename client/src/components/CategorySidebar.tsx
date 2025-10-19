import { useQuery } from "@tanstack/react-query";
import { type Category } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { X, ChevronRight } from "lucide-react";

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
  const { data: allCategories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Build hierarchical structure
  const rootCategories = allCategories.filter((cat) => !cat.parentId);
  
  const getChildren = (parentId: string) => {
    return allCategories.filter((cat) => cat.parentId === parentId);
  };

  const renderCategory = (category: Category, level: number = 0) => {
    const children = getChildren(category.id);
    const hasChildren = children.length > 0;
    const isSelected = selectedCategoryId === category.id;

    if (hasChildren) {
      return (
        <AccordionItem key={category.id} value={category.id} className="border-0">
          <div className="flex items-center">
            <AccordionTrigger
              className="flex-1 py-2 px-3 text-sm hover-elevate rounded-md flex items-center justify-between"
              data-testid={`accordion-category-${category.slug}`}
            >
              <span className="text-left font-medium">{category.name}</span>
            </AccordionTrigger>
            <Button
              size="sm"
              variant={isSelected ? "secondary" : "ghost"}
              className="ml-1 h-8 px-2"
              onClick={() => {
                onCategorySelect(category.id);
                onClose();
              }}
              data-testid={`button-category-${category.slug}`}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <AccordionContent className="pl-4 pt-1 pb-0">
            {children.map((child) => renderCategory(child, level + 1))}
          </AccordionContent>
        </AccordionItem>
      );
    }

    return (
      <Button
        key={category.id}
        variant={isSelected ? "secondary" : "ghost"}
        className="w-full justify-start text-left h-auto py-2 px-3 mb-1"
        onClick={() => {
          onCategorySelect(category.id);
          onClose();
        }}
        data-testid={`button-category-${category.slug}`}
      >
        <span className="text-sm whitespace-normal break-words">{category.name}</span>
      </Button>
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
              variant={selectedCategoryId === null ? "secondary" : "ghost"}
              className="w-full justify-start text-left h-auto py-3 px-3 mb-2"
              onClick={() => {
                onCategorySelect(null);
                onClose();
              }}
              data-testid="button-category-all"
            >
              <span className="text-sm font-medium">Все категории</span>
            </Button>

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
