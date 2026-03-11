import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { type Listing, currencySymbols, type Currency } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Phone, Mail, ArrowLeft, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [imgIndex, setImgIndex] = useState(0);

  const { data: listing, isLoading } = useQuery<Listing>({
    queryKey: ["/api/listings", id],
    queryFn: () => fetch(`/api/listings/${id}`).then(r => {
      if (!r.ok) throw new Error("Объявление не найдено");
      return r.json();
    }),
  });

  const { data: me } = useQuery<{ id: string; role: string } | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/listings/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      toast({ title: "Объявление удалено" });
      navigate("/listings");
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4 animate-pulse">
        <div className="h-8 bg-muted rounded w-1/2" />
        <div className="h-64 bg-muted rounded" />
        <div className="h-4 bg-muted rounded w-full" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground text-lg mb-4">Объявление не найдено</p>
        <Button onClick={() => navigate("/listings")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          К объявлениям
        </Button>
      </div>
    );
  }

  const canDelete = me && (me.id === listing.userId || me.role === "admin");
  const images = listing.images ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/listings")} className="mb-4" data-testid="button-back">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Все объявления
      </Button>

      {images.length > 0 && (
        <div className="relative w-full mb-6 bg-muted rounded-md overflow-hidden" style={{ aspectRatio: "16/9" }}>
          <img
            src={images[imgIndex]}
            alt={listing.title}
            className="w-full h-full object-contain"
            data-testid="img-listing-main"
          />
          {images.length > 1 && (
            <>
              <button
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 rounded-full p-1"
                onClick={() => setImgIndex(i => (i - 1 + images.length) % images.length)}
                data-testid="button-img-prev"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 rounded-full p-1"
                onClick={() => setImgIndex(i => (i + 1) % images.length)}
                data-testid="button-img-next"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {images.map((_, i) => (
                  <button
                    key={i}
                    className={`h-2 w-2 rounded-full transition-colors ${i === imgIndex ? "bg-primary" : "bg-background/60"}`}
                    onClick={() => setImgIndex(i)}
                    data-testid={`button-img-dot-${i}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-listing-title">{listing.title}</h1>
          {listing.price && (
            <p className="text-2xl font-bold text-primary mt-1" data-testid="text-listing-price">
              {listing.price.toLocaleString("ru-RU")} {currencySymbols[listing.currency as Currency] || listing.currency}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            {listing.createdAt ? format(new Date(listing.createdAt), "d MMMM yyyy", { locale: ru }) : ""}
          </p>
        </div>
        {canDelete && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            data-testid="button-delete-listing"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Удалить
          </Button>
        )}
      </div>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-2">Описание</h2>
          <p className="text-sm whitespace-pre-line" data-testid="text-listing-description">{listing.description}</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-3">Контакты продавца</h2>
          <div className="space-y-2">
            <p className="text-sm font-medium" data-testid="text-listing-contact-name">{listing.contactName}</p>
            <a
              href={`tel:${listing.contactPhone}`}
              className="flex items-center gap-2 text-primary hover:underline text-sm"
              data-testid="link-listing-phone"
            >
              <Phone className="h-4 w-4" />
              {listing.contactPhone}
            </a>
            {listing.contactEmail && (
              <a
                href={`mailto:${listing.contactEmail}`}
                className="flex items-center gap-2 text-primary hover:underline text-sm"
                data-testid="link-listing-email"
              >
                <Mail className="h-4 w-4" />
                {listing.contactEmail}
              </a>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
