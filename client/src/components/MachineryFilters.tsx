import { useState, useEffect } from "react";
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
import { X, Search } from "lucide-react";
import { machineTypes, materials } from "@shared/schema";

export interface MachineryFilterState {
  machineType: string;
  material: string;
}

interface MachineryFiltersProps {
  filters: MachineryFilterState;
  onFilterChange: (filters: MachineryFilterState) => void;
  onReset: () => void;
}

export function MachineryFilters({ filters, onFilterChange, onReset }: MachineryFiltersProps) {
  const [stagedFilters, setStagedFilters] = useState<MachineryFilterState>(filters);

  useEffect(() => {
    setStagedFilters(filters);
  }, [filters]);

  const hasActiveFilters =
    stagedFilters.machineType ||
    stagedFilters.material;

  const handleChange = (key: keyof MachineryFilterState, value: string) => {
    setStagedFilters({
      ...stagedFilters,
      [key]: value,
    });
  };

  const handleApplyFilters = () => {
    onFilterChange(stagedFilters);
  };

  const handleReset = () => {
    const emptyFilters: MachineryFilterState = {
      machineType: "",
      material: "",
    };
    setStagedFilters(emptyFilters);
    onReset();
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
                onClick={handleReset}
                data-testid="button-reset-filters"
              >
                <X className="h-4 w-4 mr-1" />
                Сбросить
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
            {/* Machine Type Filter */}
            <div className="space-y-2">
              <Label htmlFor="machine-type">Тип станка</Label>
              <Select
                value={stagedFilters.machineType}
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
                value={stagedFilters.material}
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
          </div>

          {/* Apply Filters Button */}
          <div className="flex justify-end pt-4">
            <Button
              onClick={handleApplyFilters}
              data-testid="button-apply-filters"
              className="min-w-[120px]"
            >
              <Search className="h-4 w-4 mr-2" />
              Найти
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
