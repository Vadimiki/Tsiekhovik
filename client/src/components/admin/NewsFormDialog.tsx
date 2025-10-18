import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertNewsSchema, type InsertNews, type News } from "@shared/schema";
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

interface NewsFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  news: News | null;
}

export function NewsFormDialog({
  open,
  onOpenChange,
  news,
}: NewsFormDialogProps) {
  const { toast } = useToast();
  const isEditing = !!news;

  const form = useForm<InsertNews>({
    resolver: zodResolver(insertNewsSchema),
    defaultValues: {
      title: "",
      content: "",
      imageUrl: "",
    },
  });

  useEffect(() => {
    if (news) {
      form.reset({
        title: news.title,
        content: news.content,
        imageUrl: news.imageUrl || "",
      });
    } else {
      form.reset({
        title: "",
        content: "",
        imageUrl: "",
      });
    }
  }, [news, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: InsertNews) => {
      if (isEditing) {
        return apiRequest("PUT", `/api/news/${news.id}`, data);
      } else {
        return apiRequest("POST", "/api/news", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({
        title: isEditing ? "Новость обновлена" : "Новость добавлена",
        description: isEditing ? "Изменения сохранены" : "Новая новость опубликована",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось сохранить новость",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertNews) => {
    saveMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="dialog-news-form">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Редактировать новость" : "Добавить новость"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Заголовок *</FormLabel>
                  <FormControl>
                    <Input {...field} data-testid="input-title" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Содержание *</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={8} data-testid="textarea-content" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL изображения</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://example.com/news-image.jpg" data-testid="input-image-url" />
                  </FormControl>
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
                  : "Опубликовать"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
