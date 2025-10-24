import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";
import { machineTypes, materials, purposes } from "@shared/schema";

export interface MachineryFilterState {
  machineType: string;
  material: string;
  purpose: string;
  minPrice: string;
  maxPrice: string;
}

interface MachineryFiltersProps {
  filters: MachineryFilterState;
  onFilterChange: (filters: MachineryFilterState) => void;
  onReset: () => void;
}

export function MachineryFilters({ filters, onFilterChange, onReset }: MachineryFiltersProps) {
  const hasActiveFilters =
    filters.machineType ||
    filters.material ||
    filters.purpose ||
    filters.minPrice ||
    filters.maxPrice;

  const handleChange = (key: keyof MachineryFilterState, value: string) => {
    onFilterChange({
      ...filters,
      [key]: value,
    });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Фильтры</h3>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onReset}
                data-testid="button-reset-filters"
              >
                <X className="h-4 w-4 mr-1" />
                Сбросить
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {/* Machine Type Filter */}
            <div className="space-y-2">
              <Label htmlFor="machine-type">Тип станка</Label>
              <Select
                value={filters.machineType}
                onValueChange={(value) =>
                  handleChange("machineType", value === "all" ? "" : value)
                }
              >
                <SelectTrigger id="machine-type" data-testid="select-machine-type">
                  <SelectValue placeholder="Все типы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все типы</SelectItem>
                  {machineTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Material Filter */}
            <div className="space-y-2">
              <Label htmlFor="material">Материал обработки</Label>
              <Select
                value={filters.material}
                onValueChange={(value) =>
                  handleChange("material", value === "all" ? "" : value)
                }
              >
                <SelectTrigger id="material" data-testid="select-material">
                  <SelectValue placeholder="Все материалы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все материалы</SelectItem>
                  {materials.map((material) => (
                    <SelectItem key={material} value={material}>
                      {material}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Purpose Filter */}
            <div className="space-y-2">
              <Label htmlFor="purpose">Назначение</Label>
              <Select
                value={filters.purpose}
                onValueChange={(value) =>
                  handleChange("purpose", value === "all" ? "" : value)
                }
              >
                <SelectTrigger id="purpose" data-testid="select-purpose">
                  <SelectValue placeholder="Любое" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Любое</SelectItem>
                  {purposes.map((purpose) => (
                    <SelectItem key={purpose} value={purpose}>
                      {purpose}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Price Range Filters */}
            <div className="space-y-2">
              <Label htmlFor="min-price">Цена от (₽)</Label>
              <Input
                id="min-price"
                type="number"
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => handleChange("minPrice", e.target.value)}
                data-testid="input-min-price"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="max-price">Цена до (₽)</Label>
              <Input
                id="max-price"
                type="number"
                placeholder="∞"
                value={filters.maxPrice}
                onChange={(e) => handleChange("maxPrice", e.target.value)}
                data-testid="input-max-price"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
