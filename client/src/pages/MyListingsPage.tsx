import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { type Listing, currencySymbols, type Currency } from "@shared/schema";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ArrowLeft, Clock } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const statusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "На модерации", variant: "secondary" },
  approved: { label: "Опубликовано", variant: "default" },
  rejected: { label: "Отклонено", variant: "destructive" },
};

export default function MyListingsPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: me, isLoading: authLoading } = useQuery<{ id: string } | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const { data: listings = [], isLoading } = useQuery<Listing[]>({
    queryKey: ["/api/my-listings"],
    enabled: !!me,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/listings/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      toast({ title: "Объявление удалено" });
    },
  });

  if (authLoading) return null;

  if (!me) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">Необходимо войти в систему</p>
        <Link href="/profile"><Button>Войти</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Link href="/listings">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold flex-1">Мои объявления</h1>
        <Link href="/create-listing">
          <Button size="sm" data-testid="button-create-listing">
            <Plus className="h-4 w-4 mr-2" />
            Новое объявление
          </Button>
        </Link>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-20 pt-4" />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && listings.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">У вас нет объявлений</p>
            <Link href="/create-listing">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Разместить объявление
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {listings.map((listing) => {
          const status = statusLabel[listing.status] ?? statusLabel.pending;
          return (
            <Card key={listing.id} data-testid={`card-my-listing-${listing.id}`}>
              <CardContent className="pt-4">
                <div className="flex items-start gap-3 flex-wrap">
                  {listing.images && listing.images.length > 0 && (
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="w-20 h-16 object-cover rounded-md flex-shrink-0 bg-muted"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="font-semibold line-clamp-1" data-testid={`text-my-listing-title-${listing.id}`}>
                          {listing.title}
                        </p>
                        {listing.price && (
                          <p className="text-primary font-medium text-sm">
                            {listing.price.toLocaleString("ru-RU")} {currencySymbols[listing.currency as Currency] || listing.currency}
                          </p>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Clock className="h-3 w-3" />
                          {listing.createdAt ? format(new Date(listing.createdAt), "d MMM yyyy", { locale: ru }) : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={status.variant} data-testid={`badge-listing-status-${listing.id}`}>
                          {status.label}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(listing.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-my-listing-${listing.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {listing.status === "approved" && (
                      <Link href={`/listings/${listing.id}`}>
                        <Button variant="link" size="sm" className="p-0 h-auto mt-1" data-testid={`link-view-listing-${listing.id}`}>
                          Посмотреть
                        </Button>
                      </Link>
                    )}
                    {listing.status === "rejected" && (
                      <p className="text-xs text-destructive mt-1">Объявление отклонено модератором</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
