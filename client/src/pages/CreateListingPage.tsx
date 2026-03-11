import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { insertListingSchema, type InsertListing, currencies, currencyNames } from "@shared/schema";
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
import { ArrowLeft, Plus, X, Info } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

const formSchema = insertListingSchema.extend({
  title: z.string().min(5, "Минимум 5 символов"),
  description: z.string().min(20, "Минимум 20 символов"),
  contactName: z.string().min(2, "Укажите имя"),
  contactPhone: z.string().min(7, "Укажите телефон"),
});

export default function CreateListingPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [imageUrls, setImageUrls] = useState<string[]>([""]);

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

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof formSchema>) =>
      apiRequest("POST", "/api/listings", {
        ...data,
        images: imageUrls.map(u => u.trim()).filter(Boolean),
      }),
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
            <CardContent className="space-y-2">
              {imageUrls.map((url, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder="URL фотографии"
                    value={url}
                    onChange={e => {
                      const next = [...imageUrls];
                      next[index] = e.target.value;
                      setImageUrls(next);
                    }}
                    data-testid={`input-listing-image-${index}`}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setImageUrls(imageUrls.filter((_, i) => i !== index))}
                    data-testid={`button-remove-image-${index}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {imageUrls.length < 5 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setImageUrls([...imageUrls, ""])}
                  data-testid="button-add-image"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Добавить фото
                </Button>
              )}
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
            disabled={createMutation.isPending}
            data-testid="button-submit-listing"
          >
            {createMutation.isPending ? "Отправка..." : "Отправить на модерацию"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
