import { Machinery } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, FileText, Star, ShoppingCart } from "lucide-react";
import { Link } from "wouter";

interface MachineryCardProps {
  machinery: Machinery;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  comparisonMode?: boolean;
  comparisonHighlight?: "best" | "worst" | null;
  user?: any;
  onAddToCart?: (machineryId: string) => void;
  isAddingToCart?: boolean;
}

export function MachineryCard({
  machinery,
  isSelected,
  onToggleSelect,
  comparisonMode,
  comparisonHighlight,
  user,
  onAddToCart,
  isAddingToCart,
}: MachineryCardProps) {
  const getRatingColor = (rating: number) => {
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
            {machinery.rating}/5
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
          <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
            <img
              src={machinery.images[0]}
              alt={machinery.name}
              className="w-full h-full object-contain"
              data-testid={`img-machinery-${machinery.id}`}
            />
          </div>
        </div>
      )}

      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-3" data-testid={`text-description-${machinery.id}`}>
          {machinery.description}
        </p>
        {machinery.price && (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold" data-testid={`text-price-${machinery.id}`}>
              {machinery.price.toLocaleString('ru-RU')} ₽
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-2 pt-0">
        {user && onAddToCart && (
          <Button
            className="w-full"
            variant="default"
            onClick={() => onAddToCart(machinery.id)}
            disabled={isAddingToCart}
            data-testid={`button-add-to-cart-${machinery.id}`}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {isAddingToCart ? "Добавление..." : "Добавить в корзину"}
          </Button>
        )}
        <div className="flex gap-2 w-full">
          <Link href={`/machinery/${machinery.id}`} className="flex-1">
            <Button variant="outline" className="w-full" data-testid={`button-details-${machinery.id}`}>
              <FileText className="h-4 w-4 mr-2" />
              Подробнее
            </Button>
          </Link>
          {machinery.proposalUrl && (
            <Button
              variant="default"
              size="icon"
              asChild
              data-testid={`button-download-${machinery.id}`}
            >
              <a href={machinery.proposalUrl} download>
                <Download className="h-4 w-4" />
              </a>
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
