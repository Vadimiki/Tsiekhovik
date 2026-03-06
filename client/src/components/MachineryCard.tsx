import { Machinery, currencySymbols, type Currency } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, FileText, Star, ShoppingCart, Check } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MachineryCardProps {
  machinery: Machinery;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  comparisonMode?: boolean;
  comparisonHighlight?: "best" | "worst" | null;
}

export function MachineryCard({
  machinery,
  isSelected,
  onToggleSelect,
  comparisonMode,
  comparisonHighlight,
}: MachineryCardProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/me"],
  });

  const { data: cartItems = [] } = useQuery<any[]>({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  const isInCart = cartItems.some((item: any) => item.machineryId === machinery.id);

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/cart", { machineryId: machinery.id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Добавлено в корзину",
        description: `${machinery.name} добавлен в корзину`,
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось добавить товар в корзину",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = () => {
    if (!user) {
      toast({
        title: "Требуется авторизация",
        description: "Войдите в систему для добавления товаров в корзину",
      });
      setLocation("/forum/login");
      return;
    }
    addToCartMutation.mutate();
  };

  const getRatingColor = (rating: number) => {
    if (rating === 0) return "text-muted-foreground";
    if (rating >= 4) return "text-primary";
    if (rating <= 2) return "text-destructive";
    return "text-muted-foreground";
  };

  const cardClassName = comparisonHighlight === "best"
    ? "border-primary/50 bg-primary/5"
    : comparisonHighlight === "worst"
    ? "border-destructive/50 bg-destructive/5"
    : "";

  return (
    <Card className={`hover-elevate transition-all duration-200 ${cardClassName}`} data-testid={`card-machinery-${machinery.id}`}>
      <CardHeader className="space-y-3 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <Link href={`/machinery/${machinery.id}`}>
              <h3 className="text-lg font-semibold leading-tight hover:text-primary transition-colors cursor-pointer line-clamp-2" data-testid={`text-machinery-name-${machinery.id}`}>
                {machinery.name}
              </h3>
            </Link>
            <Badge variant="outline" className="mt-2" data-testid={`badge-category-${machinery.id}`}>
              {machinery.category}
            </Badge>
          </div>
          {comparisonMode && onToggleSelect && (
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => onToggleSelect(machinery.id)}
              data-testid={`checkbox-select-${machinery.id}`}
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${i < machinery.rating ? getRatingColor(machinery.rating) : "text-muted"} ${i < machinery.rating ? "fill-current" : ""}`}
              />
            ))}
          </div>
          <span className={`text-sm font-medium ${getRatingColor(machinery.rating)}`} data-testid={`text-rating-${machinery.id}`}>
            {machinery.rating === 0 ? "Нет оценки" : `${machinery.rating}/5`}
          </span>
          {comparisonHighlight && (
            <Badge
              variant={comparisonHighlight === "best" ? "default" : "destructive"}
              className="ml-auto"
              data-testid={`badge-comparison-${machinery.id}`}
            >
              {comparisonHighlight === "best" ? "Лучший" : "Худший"}
            </Badge>
          )}
        </div>
      </CardHeader>

      {machinery.images && machinery.images.length > 0 && (
        <div className="px-6 pb-3">
          <Link href={`/machinery/${machinery.id}`}>
            <div className="aspect-video w-full overflow-hidden rounded-md bg-muted cursor-pointer">
              <img
                src={machinery.images[0]}
                alt={machinery.name}
                className="w-full h-full object-contain"
                data-testid={`img-machinery-${machinery.id}`}
              />
            </div>
          </Link>
        </div>
      )}

      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-3" data-testid={`text-description-${machinery.id}`}>
          {machinery.description}
        </p>
        {machinery.price && (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold" data-testid={`text-price-${machinery.id}`}>
              {currencySymbols[(machinery.currency as Currency) || "RUB"]}{machinery.price.toLocaleString('ru-RU')}
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2 pt-0">
        <Link href={`/machinery/${machinery.id}`} className="flex-1">
          <Button variant="outline" className="w-full" data-testid={`button-details-${machinery.id}`}>
            <FileText className="h-4 w-4 mr-2" />
            Подробнее
          </Button>
        </Link>
        <Button
          variant={isInCart ? "secondary" : "default"}
          size="icon"
          onClick={handleAddToCart}
          disabled={isInCart || addToCartMutation.isPending}
          data-testid={`button-add-cart-${machinery.id}`}
        >
          {isInCart ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
        </Button>
        {machinery.proposalUrl && (
          <Button
            variant="outline"
            size="icon"
            asChild
            data-testid={`button-download-${machinery.id}`}
          >
            <a href={machinery.proposalUrl} download>
              <Download className="h-4 w-4" />
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
