import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type Machinery, type Category } from "@shared/schema";
import { MachineryCard } from "@/components/MachineryCard";
import { MachineryFilters, type MachineryFilterState } from "@/components/MachineryFilters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, GitCompare, X } from "lucide-react";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CatalogPageProps {
  selectedCategoryId: string | null;
}

const initialFilters: MachineryFilterState = {
  machineType: "",
  material: "",
};

export function CatalogPage({ selectedCategoryId }: CatalogPageProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([]);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [filters, setFilters] = useState<MachineryFilterState>(initialFilters);

  // Reset filters when category changes
  useEffect(() => {
    setFilters(initialFilters);
    setSearchQuery("");
  }, [selectedCategoryId]);

  const { data: machinery = [], isLoading } = useQuery<Machinery[]>({
    queryKey: ["/api/machinery"],
  });

  const { data: allCategories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: category } = useQuery<Category>({
    queryKey: ["/api/categories", selectedCategoryId],
    enabled: !!selectedCategoryId,
  });

  // Check authentication for cart functionality
  const { data: user } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  const addToCartMutation = useMutation({
    mutationFn: (machineryId: string) =>
      apiRequest("POST", "/api/cart", { machineryId, quantity: 1 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Добавлено в корзину",
        description: "Товар успешно добавлен в корзину",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось добавить в корзину",
        variant: "destructive",
      });
    },
  });

  // Helper function to get all child category IDs
  const getChildCategoryIds = (parentId: string): string[] => {
    const children = allCategories.filter(cat => cat.parentId === parentId);
    const childIds = children.map(cat => cat.id);
    // Recursively get grandchildren
    const grandchildIds = children.flatMap(child => getChildCategoryIds(child.id));
    return [...childIds, ...grandchildIds];
  };

  // Pre-compute allowed category IDs once per render (performance optimization)
  const allowedCategoryIds = selectedCategoryId 
    ? [selectedCategoryId, ...getChildCategoryIds(selectedCategoryId)]
    : [];

  const filteredMachinery = machinery.filter((item) => {
    // Category filter - include subcategories
    const matchesCategory = !selectedCategoryId || 
      (item.categoryId ? allowedCategoryIds.includes(item.categoryId) : false);
    
    // Search filter
    const matchesSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.specifications.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Machine type filter with fuzzy matching
    // Check: exact match on machineType OR category name contains the filter value
    const matchesMachineType = !filters.machineType || (() => {
      // Exact match on machineType field
      if (item.machineType === filters.machineType) {
        return true;
      }
      
      // Fuzzy match: check if category name contains the filter value
      if (item.categoryId) {
        const itemCategory = allCategories.find(cat => cat.id === item.categoryId);
        if (itemCategory) {
          const categoryNameLower = itemCategory.name.toLowerCase();
          const filterValueLower = filters.machineType.toLowerCase();
          
          // Partial match: category contains the filter value (direct match)
          if (categoryNameLower.includes(filterValueLower)) {
            return true;
          }
          
          // Normalized fuzzy match: handle Russian adjective endings (ый/ой/ая/ые/ие)
          const normalizeForMatching = (str: string) => {
            // Normalize: replace all hyphen variants with ASCII hyphen
            const normalized = str
              .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\uFE58\uFE63\uFF0D-]/g, '-') // Replace all dash variants with ASCII hyphen
              .replace(/\s+(станки?|станок|центры?|центр|машины?|машина|оборудование)\b/gi, '') // Remove common words
              .replace(/\s+и\s+/gi, ' ') // Remove "и"
              .trim();
            
            // Guard: only remove endings if string is long enough (> 4 chars)
            // This prevents empty/short strings from matching everything
            if (normalized.length > 4) {
              return normalized.slice(0, -2); // Remove last 2 chars (endings: ый/ой/ая/ые/ие)
            }
            
            return normalized;
          };
          
          const normalizedCategory = normalizeForMatching(categoryNameLower);
          const normalizedFilter = normalizeForMatching(filterValueLower);
          
          // Check if normalized category contains normalized filter
          if (normalizedCategory.includes(normalizedFilter)) {
            return true;
          }
        }
      }
      
      return false;
    })();
    
    // Material filter
    const matchesMaterial = !filters.material || item.material === filters.material;
    
    return matchesCategory && matchesSearch && matchesMachineType && matchesMaterial;
  });

  const handleToggleSelect = (id: string) => {
    setSelectedForComparison((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleClearComparison = () => {
    setSelectedForComparison([]);
    setComparisonMode(false);
  };

  const getComparisonHighlight = (item: Machinery): "best" | "worst" | null => {
    if (!comparisonMode || selectedForComparison.length < 2) return null;
    const selectedMachinery = machinery.filter((m) => selectedForComparison.includes(m.id));
    const ratings = selectedMachinery.map((m) => m.rating);
    const maxRating = Math.max(...ratings);
    const minRating = Math.min(...ratings);
    if (item.rating === maxRating && maxRating !== minRating && selectedForComparison.includes(item.id)) return "best";
    if (item.rating === minRating && maxRating !== minRating && selectedForComparison.includes(item.id)) return "worst";
    return null;
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-96 bg-card rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight" data-testid="text-page-title">
              {category?.name || "Все станки"}
            </h1>
            <p className="text-muted-foreground mt-2">
              Найдено станков: {filteredMachinery.length}
            </p>
          </div>

          {/* Search and comparison controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по названию или описанию..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={comparisonMode ? "default" : "outline"}
                onClick={() => setComparisonMode(!comparisonMode)}
                data-testid="button-toggle-comparison"
              >
                <GitCompare className="h-4 w-4 mr-2" />
                Сравнение
                {selectedForComparison.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {selectedForComparison.length}
                  </Badge>
                )}
              </Button>
              {selectedForComparison.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleClearComparison}
                  data-testid="button-clear-comparison"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {comparisonMode && selectedForComparison.length > 0 && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                {selectedForComparison.length < 2
                  ? "Выберите минимум 2 станка для сравнения"
                  : `Сравниваются ${selectedForComparison.length} станка. Лучшие отмечены зеленым, худшие - красным.`}
              </p>
            </div>
          )}
        </div>

        {/* Filters */}
        <MachineryFilters
          filters={filters}
          onFilterChange={setFilters}
          onReset={() => setFilters(initialFilters)}
        />

        {/* Machinery grid */}
        {filteredMachinery.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">
              Станки не найдены. Попробуйте изменить фильтры поиска.
            </p>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            data-testid="grid-machinery"
          >
            {filteredMachinery.map((item) => (
              <MachineryCard
                key={item.id}
                machinery={item}
                isSelected={selectedForComparison.includes(item.id)}
                onToggleSelect={handleToggleSelect}
                comparisonMode={comparisonMode}
                comparisonHighlight={
                  comparisonMode && selectedForComparison.length >= 2
                    ? getComparisonHighlight(item)
                    : null
                }
                user={user}
                onAddToCart={(machineryId) => addToCartMutation.mutate(machineryId)}
                isAddingToCart={addToCartMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
