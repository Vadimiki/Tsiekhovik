import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMachinerySchema, type InsertMachinery, type Machinery, categories } from "@shared/schema";
import { z } from "zod";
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

interface MachineryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machinery: Machinery | null;
}

const formSchema = insertMachinerySchema.extend({
  specifications: z.string().min(1, "Укажите характеристики"),
  rating: z.coerce.number().min(1).max(5),
  price: z.coerce.number().optional(),
});

export function MachineryFormDialog({
  open,
  onOpenChange,
  machinery,
}: MachineryFormDialogProps) {
  const { toast } = useToast();
  const isEditing = !!machinery;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      category: categories[0],
      description: "",
      specifications: "",
      rating: 3,
      imageUrl: "",
      proposalUrl: "",
      price: undefined,
    },
  });

  useEffect(() => {
    if (machinery) {
      form.reset({
        name: machinery.name,
        category: machinery.category,
        description: machinery.description,
        specifications: machinery.specifications,
        rating: machinery.rating,
        imageUrl: machinery.imageUrl || "",
        proposalUrl: machinery.proposalUrl || "",
        price: machinery.price || undefined,
      });
    } else {
      form.reset({
        name: "",
        category: categories[0],
        description: "",
        specifications: "",
        rating: 3,
        imageUrl: "",
        proposalUrl: "",
        price: undefined,
      });
    }
  }, [machinery, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      if (isEditing) {
        return apiRequest("PUT", `/api/machinery/${machinery.id}`, data);
      } else {
        return apiRequest("POST", "/api/machinery", data);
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
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось сохранить станок",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    saveMutation.mutate(data);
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
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Категория *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL изображения</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://example.com/image.jpg" data-testid="input-image-url" />
                  </FormControl>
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
                    <Input {...field} placeholder="/uploads/proposal.pdf" data-testid="input-proposal-url" />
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
    </Dialog>
  );
}
