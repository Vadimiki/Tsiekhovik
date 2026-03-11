import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { type Listing, currencySymbols, type Currency } from "@shared/schema";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Phone, Mail, Plus, Clock, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export default function ListingsPage() {
  const { data: listings = [], isLoading } = useQuery<Listing[]>({
    queryKey: ["/api/listings"],
  });

  const { data: me } = useQuery<{ id: string; role: string } | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const isLoggedIn = !!me;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Доска объявлений</h1>
          <p className="text-muted-foreground text-sm mt-1">Б/у станки от частных лиц и компаний</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isLoggedIn && (
            <>
              <Link href="/my-listings">
                <Button variant="outline" size="sm" data-testid="button-my-listings">
                  Мои объявления
                </Button>
              </Link>
              <Link href="/create-listing">
                <Button size="sm" data-testid="button-create-listing">
                  <Plus className="h-4 w-4 mr-2" />
                  Разместить объявление
                </Button>
              </Link>
            </>
          )}
          {!isLoggedIn && (
            <Link href="/profile">
              <Button size="sm" data-testid="button-login-to-post">
                Войдите, чтобы разместить объявление
              </Button>
            </Link>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="h-5 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/3 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="h-32 bg-muted rounded mb-3" />
                <div className="h-4 bg-muted rounded w-full mb-2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && listings.length === 0 && (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground text-lg mb-4">Объявлений пока нет</p>
            {isLoggedIn ? (
              <Link href="/create-listing">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Разместить первое объявление
                </Button>
              </Link>
            ) : (
              <Link href="/profile">
                <Button>Войти и разместить объявление</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {listings.map((listing) => (
          <Link key={listing.id} href={`/listings/${listing.id}`}>
            <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-listing-${listing.id}`}>
              {listing.images && listing.images.length > 0 && (
                <div className="w-full h-48 overflow-hidden rounded-t-md bg-muted">
                  <img
                    src={listing.images[0]}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                    data-testid={`img-listing-${listing.id}`}
                  />
                </div>
              )}
              <CardHeader className="pb-2 pt-4">
                <h3 className="font-semibold text-base leading-tight line-clamp-2" data-testid={`text-listing-title-${listing.id}`}>
                  {listing.title}
                </h3>
                {listing.price && (
                  <p className="text-primary font-bold text-lg" data-testid={`text-listing-price-${listing.id}`}>
                    {listing.price.toLocaleString("ru-RU")} {currencySymbols[listing.currency as Currency] || listing.currency}
                  </p>
                )}
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {listing.description}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{listing.createdAt ? format(new Date(listing.createdAt), "d MMM yyyy", { locale: ru }) : ""}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
