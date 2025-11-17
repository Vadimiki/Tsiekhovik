import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type Category } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, FolderPlus, EyeOff, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CategoryManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CategoryFormData {
  name: string;
  parentId: string;
}

export function CategoryManagementDialog({
  open,
  onOpenChange,
}: CategoryManagementDialogProps) {
  const { toast } = useToast();
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    parentId: "ROOT",
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const rootCategories = categories.filter((c) => !c.parentId);
  const getCategoryChildren = (parentId: string) =>
    categories.filter((c) => c.parentId === parentId);

  // Get all descendants of a category (for filtering in parent selector)
  const getAllDescendants = (categoryId: string): string[] => {
    const children = getCategoryChildren(categoryId);
    const descendants = [categoryId]; // Include self
    children.forEach((child) => {
      descendants.push(...getAllDescendants(child.id));
    });
    return descendants;
  };

  // Filter categories for parent selector (exclude current category and its descendants)
  const getAvailableParentCategories = () => {
    if (!selectedCategory) {
      return categories;
    }
    const excludedIds = getAllDescendants(selectedCategory.id);
    return categories.filter((c) => !excludedIds.includes(c.id));
  };

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; parentId: string | null }) => {
      const response = await apiRequest("POST", "/api/categories", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Категория создана",
        description: "Новая категория успешно добавлена",
      });
      resetForm();
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать категорию",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<{ name: string; parentId: string | null }>;
    }) => {
      const response = await apiRequest("PUT", `/api/categories/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Категория обновлена",
        description: "Изменения успешно сохранены",
      });
      resetForm();
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить категорию",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Категория удалена",
        description: "Категория успешно удалена",
      });
    },
    onError: (error: any) => {
      const errorMessage = error.message || "Не удалось удалить категорию";
      toast({
        title: "Ошибка",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const toggleVisibilityMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("PATCH", `/api/categories/${id}/toggle-visibility`);
      return await response.json();
    },
    onSuccess: (data: Category) => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: data.isHidden ? "Категория скрыта" : "Категория показана",
        description: data.isHidden 
          ? "Категория скрыта от обычных пользователей" 
          : "Категория снова видна всем пользователям",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось изменить видимость категории",
        variant: "destructive",
      });
    },
  });

  const handleToggleVisibility = (category: Category) => {
    toggleVisibilityMutation.mutate(category.id);
  };

  const resetForm = () => {
    setFormMode(null);
    setSelectedCategory(null);
    setFormData({ name: "", parentId: "ROOT" });
  };

  const handleCreate = (parentId?: string) => {
    setFormMode("create");
    setFormData({ name: "", parentId: parentId || "ROOT" });
  };

  const handleEdit = (category: Category) => {
    setFormMode("edit");
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      parentId: category.parentId || "ROOT",
    });
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Ошибка",
        description: "Введите название категории",
        variant: "destructive",
      });
      return;
    }

    const parentIdValue = formData.parentId === "ROOT" ? null : formData.parentId;

    if (formMode === "create") {
      createMutation.mutate({
        name: formData.name.trim(),
        parentId: parentIdValue,
      });
    } else if (formMode === "edit" && selectedCategory) {
      updateMutation.mutate({
        id: selectedCategory.id,
        data: {
          name: formData.name.trim(),
          parentId: parentIdValue,
        },
      });
    }
  };

  const handleDelete = (category: Category) => {
    if (
      window.confirm(
        `Вы уверены, что хотите удалить категорию "${category.name}"?`
      )
    ) {
      deleteMutation.mutate(category.id);
    }
  };

  const renderCategory = (category: Category, level: number = 0) => {
    const children = getCategoryChildren(category.id);
    const indent = level * 16;

    if (children.length === 0) {
      return (
        <div
          key={category.id}
          className="flex items-center justify-between py-2 px-3 hover-elevate rounded"
          style={{ marginLeft: `${indent}px` }}
        >
          <div className="flex items-center gap-2">
            {category.isHidden && <EyeOff className="h-4 w-4 text-muted-foreground" />}
            <span className={`text-sm ${category.isHidden ? 'text-muted-foreground' : ''}`}>
              {category.name}
            </span>
            <Badge variant="secondary" className="text-xs">
              Уровень {level + 1}
            </Badge>
            {category.isHidden && (
              <Badge variant="outline" className="text-xs">
                Скрыта
              </Badge>
            )}
          </div>
          <div className="flex gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleToggleVisibility(category)}
              data-testid={`button-toggle-visibility-${category.id}`}
              title={category.isHidden ? "Показать категорию" : "Скрыть категорию"}
            >
              {category.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleCreate(category.id)}
              data-testid={`button-add-child-${category.id}`}
            >
              <FolderPlus className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleEdit(category)}
              data-testid={`button-edit-${category.id}`}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(category)}
              data-testid={`button-delete-${category.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      );
    }

    return (
      <AccordionItem key={category.id} value={category.id}>
        <div className="flex items-center" style={{ marginLeft: `${indent}px` }}>
          <AccordionTrigger className="flex-1 py-2">
            <div className="flex items-center gap-2">
              {category.isHidden && <EyeOff className="h-4 w-4 text-muted-foreground" />}
              <span className={`text-sm font-medium ${category.isHidden ? 'text-muted-foreground' : ''}`}>
                {category.name}
              </span>
              <Badge variant="secondary" className="text-xs">
                Уровень {level + 1}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {children.length} подкатегорий
              </Badge>
              {category.isHidden && (
                <Badge variant="outline" className="text-xs">
                  Скрыта
                </Badge>
              )}
            </div>
          </AccordionTrigger>
          <div className="flex gap-1 pr-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleToggleVisibility(category)}
              data-testid={`button-toggle-visibility-${category.id}`}
              title={category.isHidden ? "Показать категорию" : "Скрыть категорию"}
            >
              {category.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleCreate(category.id)}
              data-testid={`button-add-child-${category.id}`}
            >
              <FolderPlus className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleEdit(category)}
              data-testid={`button-edit-${category.id}`}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(category)}
              data-testid={`button-delete-${category.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <AccordionContent>
          {children.map((child) => renderCategory(child, level + 1))}
        </AccordionContent>
      </AccordionItem>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Управление категориями</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Иерархия категорий</h3>
              <Button
                size="sm"
                onClick={() => handleCreate()}
                data-testid="button-create-root"
              >
                <Plus className="h-4 w-4 mr-2" />
                Корневая категория
              </Button>
            </div>

            <div className="border rounded-md p-4 max-h-[500px] overflow-y-auto">
              {rootCategories.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Нет категорий
                </p>
              ) : (
                <Accordion type="multiple" className="space-y-2">
                  {rootCategories.map((cat) => renderCategory(cat, 0))}
                </Accordion>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium">
              {formMode === "create"
                ? "Создание категории"
                : formMode === "edit"
                ? "Редактирование категории"
                : "Выберите категорию"}
            </h3>

            {formMode ? (
              <div className="border rounded-md p-4 space-y-4">
                <div>
                  <Label>Название категории *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Введите название"
                    data-testid="input-category-name"
                  />
                </div>

                <div>
                  <Label>Родительская категория</Label>
                  <Select
                    value={formData.parentId}
                    onValueChange={(value) =>
                      setFormData({ ...formData, parentId: value })
                    }
                  >
                    <SelectTrigger data-testid="select-parent-category">
                      <SelectValue placeholder="Корневая категория" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      <SelectItem value="ROOT">Корневая категория</SelectItem>
                      {(() => {
                        const available = getAvailableParentCategories();
                        const availableIds = new Set(available.map((c) => c.id));
                        
                        return rootCategories.map((rootCat) => {
                          if (!availableIds.has(rootCat.id)) return null;
                          
                          const level1Children = getCategoryChildren(rootCat.id).filter((child) =>
                            availableIds.has(child.id)
                          );
                          
                          return (
                            <SelectGroup key={rootCat.id}>
                              <SelectLabel className="text-primary font-bold">
                                {rootCat.name}
                              </SelectLabel>
                              <SelectItem value={rootCat.id} className="pl-4">
                                {rootCat.name}
                              </SelectItem>
                              {level1Children.map((level1Cat) => (
                                <SelectItem
                                  key={level1Cat.id}
                                  value={level1Cat.id}
                                  className="pl-8"
                                >
                                  {level1Cat.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          );
                        }).filter(Boolean);
                      })()}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={resetForm}
                    data-testid="button-cancel-form"
                  >
                    Отмена
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={
                      createMutation.isPending || updateMutation.isPending
                    }
                    data-testid="button-submit-form"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Сохранение..."
                      : formMode === "create"
                      ? "Создать"
                      : "Сохранить"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="border rounded-md p-8 text-center text-sm text-muted-foreground">
                Выберите категорию для редактирования или создайте новую
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
