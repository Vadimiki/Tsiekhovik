import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { insertListingSchema, currencies } from "@shared/schema";
import { z } from "zod";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Info, ImagePlus, X, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useState, useRef, useCallback, DragEvent } from "react";

const formSchema = insertListingSchema.extend({
  title: z.string().min(5, "Минимум 5 символов"),
  description: z.string().min(20, "Минимум 20 символов"),
  contactName: z.string().min(2, "Укажите имя"),
  contactPhone: z.string().min(7, "Укажите телефон"),
});

type UploadedImage = {
  url: string;
  previewUrl: string;
  uploading?: boolean;
  error?: boolean;
};

export default function CreateListingPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: me, isLoading: authLoading } = useQuery<{ id: string } | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      price: undefined,
      currency: "RUB",
      images: [],
      contactName: "",
      contactPhone: "",
      contactEmail: "",
    },
  });

  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      return data.url as string;
    } catch {
      return null;
    }
  }, []);

  const handleFiles = useCallback(async (files: FileList) => {
    const remaining = 5 - images.length;
    if (remaining <= 0) return;
    const selected = Array.from(files).slice(0, remaining);

    const previews: UploadedImage[] = selected.map(file => ({
      url: "",
      previewUrl: URL.createObjectURL(file),
      uploading: true,
    }));
    setImages(prev => [...prev, ...previews]);

    const uploadStartIndex = images.length;
    const results = await Promise.all(selected.map(uploadFile));

    setImages(prev => {
      const next = [...prev];
      results.forEach((url, i) => {
        const idx = uploadStartIndex + i;
        if (url) {
          next[idx] = { url, previewUrl: prev[idx].previewUrl, uploading: false };
        } else {
          next[idx] = { ...prev[idx], uploading: false, error: true };
        }
      });
      return next;
    });
  }, [images.length, uploadFile]);

  const removeImage = useCallback((index: number) => {
    setImages(prev => {
      const img = prev[index];
      if (img.previewUrl.startsWith("blob:")) URL.revokeObjectURL(img.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof formSchema>) => {
      const uploadedUrls = images.filter(img => !img.uploading && !img.error && img.url).map(img => img.url);
      return apiRequest("POST", "/api/listings", {
        ...data,
        images: uploadedUrls,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      toast({
        title: "Объявление отправлено на модерацию",
        description: "После проверки администратором оно появится на доске объявлений",
      });
      navigate("/my-listings");
    },
    onError: (err: any) => {
      toast({ title: "Ошибка", description: err.message, variant: "destructive" });
    },
  });

  const anyUploading = images.some(img => img.uploading);
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  if (authLoading) return null;

  if (!me) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">Для размещения объявления необходимо войти в систему</p>
        <Link href="/profile">
          <Button>Войти</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/listings">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Разместить объявление</h1>
      </div>

      <div className="flex items-start gap-2 p-3 bg-muted rounded-md mb-6 text-sm text-muted-foreground">
        <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <p>Объявление будет опубликовано после проверки администратором (обычно в течение 24 часов).</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Основная информация</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Название станка / оборудования</FormLabel>
                    <FormControl>
                      <Input placeholder="Например: Токарный станок 16К20" {...field} data-testid="input-listing-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Описание</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Опишите состояние станка, комплектацию, причину продажи..."
                        className="min-h-[120px]"
                        {...field}
                        data-testid="textarea-listing-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-3">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Цена</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          {...field}
                          value={field.value ?? ""}
                          onChange={e => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          data-testid="input-listing-price"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem className="w-28">
                      <FormLabel>Валюта</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-listing-currency">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {currencies.map(c => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Фотографии (до 5 штук)</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`grid grid-cols-3 gap-2 sm:grid-cols-5 p-2 rounded-md transition-colors ${dragging ? "bg-primary/10 ring-2 ring-primary ring-dashed" : ""}`}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                {images.map((img, index) => (
                  <div
                    key={index}
                    className="relative aspect-square rounded-md overflow-hidden bg-muted border border-border"
                    data-testid={`preview-image-${index}`}
                  >
                    <img
                      src={img.previewUrl}
                      alt={`Фото ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {img.uploading && (
                      <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      </div>
                    )}
                    {img.error && (
                      <div className="absolute inset-0 bg-destructive/20 flex items-center justify-center">
                        <span className="text-xs text-destructive font-medium text-center px-1">Ошибка</span>
                      </div>
                    )}
                    <button
                      type="button"
                      className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5 hover:bg-background"
                      onClick={() => removeImage(index)}
                      data-testid={`button-remove-image-${index}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}

                {images.length < 5 && (
                  <button
                    type="button"
                    className="aspect-square rounded-md border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover-elevate"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-add-photo"
                  >
                    <ImagePlus className="h-6 w-6" />
                    <span className="text-xs">Добавить</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={e => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFiles(e.target.files);
                    e.target.value = "";
                  }
                }}
                data-testid="input-file-upload"
              />

              <p className="text-xs text-muted-foreground mt-2">
                Поддерживаются форматы JPG, PNG, WebP. Максимум 5 фотографий. Можно перетащить файлы прямо сюда.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Контактные данные</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="contactName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Имя / Компания</FormLabel>
                    <FormControl>
                      <Input placeholder="Иван Иванов" {...field} data-testid="input-listing-contact-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Телефон</FormLabel>
                    <FormControl>
                      <Input placeholder="+7 900 000-00-00" {...field} data-testid="input-listing-contact-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contactEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (необязательно)</FormLabel>
                    <FormControl>
                      <Input placeholder="email@example.com" {...field} data-testid="input-listing-contact-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Button
            type="submit"
            className="w-full"
            disabled={createMutation.isPending || anyUploading}
            data-testid="button-submit-listing"
          >
            {anyUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Загрузка фото...
              </>
            ) : createMutation.isPending ? (
              "Отправка..."
            ) : (
              "Отправить на модерацию"
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
