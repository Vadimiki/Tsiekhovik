import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMachinerySchema, type InsertMachinery, type Machinery, type Category } from "@shared/schema";
import { z } from "zod";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Plus, X } from "lucide-react";

interface MachineryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machinery: Machinery | null;
}

const formSchema = insertMachinerySchema.extend({
  specifications: z.string().min(1, "Укажите характеристики"),
  rating: z.coerce.number().min(1).max(5),
  price: z.coerce.number().optional(),
  videoUrl: z.string().optional().refine(
    (val) => !val || val === '' || z.string().url().safeParse(val).success,
    { message: "Введите корректный URL или оставьте поле пустым" }
  ),
  images: z.array(z.string()).optional(),
  categoryId: z.string().min(1, "Выберите категорию"),
});

export function MachineryFormDialog({
  open,
  onOpenChange,
  machinery,
}: MachineryFormDialogProps) {
  const { toast } = useToast();
  const isEditing = !!machinery;
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryParentId, setNewCategoryParentId] = useState<string>("");

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Group categories hierarchically
  const rootCategories = categories.filter(c => !c.parentId);
  const getCategoryChildren = (parentId: string) => {
    return categories.filter(c => c.parentId === parentId);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      category: "",
      categoryId: "",
      description: "",
      specifications: "",
      rating: 3,
      images: [],
      videoUrl: "",
      proposalUrl: "",
      price: undefined,
    },
  });

  useEffect(() => {
    if (machinery) {
      const machineryImages = machinery.images && machinery.images.length > 0 ? machinery.images : [""];
      setImageUrls(machineryImages);
      form.reset({
        name: machinery.name,
        category: machinery.category,
        categoryId: machinery.categoryId || "",
        description: machinery.description,
        specifications: machinery.specifications,
        rating: machinery.rating,
        images: machinery.images || [],
        videoUrl: machinery.videoUrl || "",
        proposalUrl: machinery.proposalUrl || "",
        price: machinery.price || undefined,
      });
    } else {
      setImageUrls([""]);
      form.reset({
        name: "",
        category: "",
        categoryId: "",
        description: "",
        specifications: "",
        rating: 3,
        images: [],
        videoUrl: "",
        proposalUrl: "",
        price: undefined,
      });
    }
  }, [machinery, form]);

  const createCategoryMutation = useMutation<Category, Error, { name: string; parentId: string | null }>({
    mutationFn: async (data: { name: string; parentId: string | null }) => {
      const response = await apiRequest("POST", "/api/categories", data);
      const newCategory = await response.json();
      return newCategory as Category;
    },
    onSuccess: (newCategory) => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Категория создана",
        description: `Категория "${newCategory.name}" успешно создана`,
      });
      // Automatically select the new category
      form.setValue("categoryId", newCategory.id);
      setCategoryDialogOpen(false);
      setNewCategoryName("");
      setNewCategoryParentId("");
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать категорию",
        variant: "destructive",
      });
    },
  });

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "Ошибка",
        description: "Введите название категории",
        variant: "destructive",
      });
      return;
    }
    createCategoryMutation.mutate({
      name: newCategoryName.trim(),
      parentId: newCategoryParentId || null,
    });
  };

  const saveMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      // Filter out empty image URLs and validate remaining ones
      const filteredImages = imageUrls
        .map(url => url.trim())
        .filter(url => url !== "");
      
      // Validate that all filtered images are valid URLs
      const invalidUrls = filteredImages.filter(url => {
        try {
          new URL(url);
          return false;
        } catch {
          return true;
        }
      });

      if (invalidUrls.length > 0) {
        throw new Error(`Некорректные URL изображений: ${invalidUrls.join(', ')}`);
      }

      // Get category name for backward compatibility
      const selectedCategory = categories.find(c => c.id === data.categoryId);
      const categoryName = selectedCategory?.name || data.category || "";

      const submitData = { 
        ...data, 
        category: categoryName, // Legacy field
        categoryId: data.categoryId, // New field for hierarchical filtering
        images: filteredImages,
        videoUrl: data.videoUrl?.trim() || "",
      };
      
      console.log("[FORM] Submitting machinery data:", submitData);
      console.log("[FORM] Selected categoryId:", data.categoryId);
      console.log("[FORM] Selected category name:", categoryName);
      
      if (isEditing) {
        return apiRequest("PUT", `/api/machinery/${machinery.id}`, submitData);
      } else {
        return apiRequest("POST", "/api/machinery", submitData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/machinery"] });
      toast({
        title: isEditing ? "Станок обновлен" : "Станок добавлен",
        description: isEditing ? "Изменения сохранены" : "Новый станок добавлен в каталог",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      console.error("Ошибка сохранения станка:", error);
      const errorMessage = error.message || "Не удалось сохранить станок";
      toast({
        title: "Ошибка",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    saveMutation.mutate(data);
  };

  const addImageUrl = () => {
    if (imageUrls.length < 10) {
      setImageUrls([...imageUrls, ""]);
    }
  };

  const removeImageUrl = (index: number) => {
    const updated = imageUrls.filter((_, i) => i !== index);
    setImageUrls(updated.length > 0 ? updated : [""]);
  };

  const updateImageUrl = (index: number, value: string) => {
    const updated = [...imageUrls];
    updated[index] = value;
    setImageUrls(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="dialog-machinery-form">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Редактировать станок" : "Добавить станок"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Название *</FormLabel>
                  <FormControl>
                    <Input {...field} data-testid="input-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Категория *</FormLabel>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCategoryDialogOpen(true)}
                      data-testid="button-create-category"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Создать категорию
                    </Button>
                  </div>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Выберите категорию..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-[400px]">
                      {rootCategories.map((rootCat) => {
                        const level1Children = getCategoryChildren(rootCat.id);
                        return (
                          <SelectGroup key={rootCat.id}>
                            <SelectLabel className="text-primary font-bold">
                              {rootCat.name}
                            </SelectLabel>
                            {level1Children.map((level1Cat) => {
                              const level2Children = getCategoryChildren(level1Cat.id);
                              if (level2Children.length > 0) {
                                // Has subcategories - show as group
                                return (
                                  <SelectGroup key={level1Cat.id}>
                                    <SelectLabel className="pl-4 text-sm font-semibold">
                                      {level1Cat.name}
                                    </SelectLabel>
                                    {level2Children.map((level2Cat) => (
                                      <SelectItem 
                                        key={level2Cat.id} 
                                        value={level2Cat.id}
                                        className="pl-8"
                                      >
                                        {level2Cat.name}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                );
                              } else {
                                // No subcategories - show directly
                                return (
                                  <SelectItem 
                                    key={level1Cat.id} 
                                    value={level1Cat.id}
                                    className="pl-4"
                                  >
                                    {level1Cat.name}
                                  </SelectItem>
                                );
                              }
                            })}
                          </SelectGroup>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Выберите сначала основную категорию, затем подкатегорию
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Описание *</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} data-testid="textarea-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="specifications"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Технические характеристики (JSON) *</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={6}
                      placeholder='{"Мощность": "5 кВт", "Вес": "1200 кг"}'
                      data-testid="textarea-specifications"
                    />
                  </FormControl>
                  <FormDescription>
                    Введите характеристики в формате JSON
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Рейтинг (1-5) *</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" max="5" {...field} data-testid="input-rating" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Цена (₽)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} data-testid="input-price" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2">
              <FormLabel>URL изображений (до 10)</FormLabel>
              <FormDescription>
                Добавьте ссылки на изображения станка
              </FormDescription>
              {imageUrls.map((url, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={url}
                    onChange={(e) => updateImageUrl(index, e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    data-testid={`input-image-url-${index}`}
                  />
                  {imageUrls.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeImageUrl(index)}
                      data-testid={`button-remove-image-${index}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              {imageUrls.length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addImageUrl}
                  data-testid="button-add-image"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Добавить изображение
                </Button>
              )}
            </div>

            <FormField
              control={form.control}
              name="videoUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL видео</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      placeholder="https://www.youtube.com/watch?v=..." 
                      data-testid="input-video-url"
                    />
                  </FormControl>
                  <FormDescription>
                    YouTube, Vimeo или прямая ссылка на видео
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="proposalUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL коммерческого предложения</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value || ""} placeholder="/uploads/proposal.pdf" data-testid="input-proposal-url" />
                  </FormControl>
                  <FormDescription>
                    Путь к файлу КП на сервере
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Отмена
              </Button>
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                data-testid="button-submit"
              >
                {saveMutation.isPending
                  ? "Сохранение..."
                  : isEditing
                  ? "Сохранить изменения"
                  : "Добавить станок"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>

      {/* Category Creation Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent data-testid="dialog-create-category">
          <DialogHeader>
            <DialogTitle>Создать новую категорию</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <FormLabel>Название категории *</FormLabel>
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Например: Токарные станки"
                data-testid="input-category-name"
              />
            </div>
            <div>
              <FormLabel>Родительская категория</FormLabel>
              <Select
                value={newCategoryParentId}
                onValueChange={setNewCategoryParentId}
              >
                <SelectTrigger data-testid="select-parent-category">
                  <SelectValue placeholder="Не выбрано (корневая категория)" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <SelectItem value="">Не выбрано (корневая категория)</SelectItem>
                  {rootCategories.map((rootCat) => {
                    const level1Children = getCategoryChildren(rootCat.id);
                    return (
                      <SelectGroup key={rootCat.id}>
                        <SelectLabel className="text-primary font-bold">
                          {rootCat.name}
                        </SelectLabel>
                        <SelectItem value={rootCat.id} className="pl-4">
                          {rootCat.name}
                        </SelectItem>
                        {level1Children.map((level1Cat) => (
                          <SelectItem key={level1Cat.id} value={level1Cat.id} className="pl-8">
                            {level1Cat.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCategoryDialogOpen(false);
                  setNewCategoryName("");
                  setNewCategoryParentId("");
                }}
                data-testid="button-cancel-category"
              >
                Отмена
              </Button>
              <Button
                type="button"
                onClick={handleCreateCategory}
                disabled={createCategoryMutation.isPending}
                data-testid="button-save-category"
              >
                {createCategoryMutation.isPending ? "Создание..." : "Создать"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
