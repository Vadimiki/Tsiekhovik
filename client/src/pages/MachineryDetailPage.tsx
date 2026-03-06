import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type Machinery, type Review, insertReviewSchema, currencySymbols, type Currency } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { RequestInvoiceModal } from "@/components/RequestInvoiceModal";
import { RequestProposalModal } from "@/components/RequestProposalModal";
import { MachineryProactiveChat, type MachineryChatContext } from "@/components/MachineryProactiveChat";
import { ArrowLeft, Download, FileText, Star, Play, MessageCircle, CreditCard, ShoppingCart, Check, WifiOff } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

function getYouTubeEmbedUrl(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return `https://www.youtube.com/embed/${match[1]}`;
    }
  }
  return null;
}

function getVimeoEmbedUrl(url: string): string | null {
  const match = url.match(/vimeo\.com\/(\d+)/);
  if (match) {
    return `https://player.vimeo.com/video/${match[1]}`;
  }
  return null;
}

function VideoPlayer({ videoUrl }: { videoUrl: string }) {
  const youtubeUrl = getYouTubeEmbedUrl(videoUrl);
  const vimeoUrl = getVimeoEmbedUrl(videoUrl);
  const embedUrl = youtubeUrl || vimeoUrl || videoUrl;

  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
      <iframe
        src={embedUrl}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        data-testid="video-player"
      />
    </div>
  );
}

interface MachineryDetailPageProps {
  onChatOpen?: (machineryContext?: MachineryChatContext) => void;
}

export function MachineryDetailPage({ onChatOpen }: MachineryDetailPageProps) {
  const { id } = useParams();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const { data: machinery, isLoading, isError, error } = useQuery<Machinery>({
    queryKey: ["/api/machinery", id],
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
  });

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ["/api/machinery", id, "reviews"],
    enabled: !!id,
  });

  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/me"],
  });

  const { data: cartItems = [] } = useQuery<any[]>({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  const isInCart = cartItems.some((item: any) => item.machineryId === id);

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/cart", { machineryId: id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Добавлено в корзину",
        description: `${machinery?.name} добавлен в корзину`,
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

  const createReviewMutation = useMutation({
    mutationFn: (data: { rating: number; comment: string }) =>
      apiRequest("POST", `/api/machinery/${id}/reviews`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/machinery", id, "reviews"] });
      setRating(5);
      setComment("");
      toast({
        title: "Отзыв отправлен",
        description: "Ваш отзыв будет опубликован после модерации",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось отправить отзыв. Войдите в систему",
        variant: "destructive",
      });
    },
  });

  const handleSubmitReview = () => {
    if (comment.length < 10) {
      toast({
        title: "Ошибка",
        description: "Отзыв должен содержать минимум 10 символов",
        variant: "destructive",
      });
      return;
    }
    createReviewMutation.mutate({ rating, comment });
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="h-8 w-32 bg-card rounded animate-pulse" />
          <div className="h-96 bg-card rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (!machinery) {
    return (
      <div className="flex-1 p-6">
        <div className="max-w-5xl mx-auto text-center py-12">
          {isOffline ? (
            <>
              <WifiOff className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-4">Нет подключения к интернету</h2>
              <p className="text-muted-foreground mb-6">Данные этого станка не сохранены в кеше. Попробуйте позже когда появится интернет.</p>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold mb-4">Станок не найден</h2>
            </>
          )}
          <Link href="/">
            <Button>Вернуться к каталогу</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Specifications as plain text (not JSON)
  const specifications = machinery.specifications || "";

  const getRatingColor = (rating: number) => {
    if (rating === 0) return "text-muted-foreground";
    if (rating >= 4) return "text-primary";
    if (rating <= 2) return "text-destructive";
    return "text-muted-foreground";
  };

  const hasImages = machinery.images && machinery.images.length > 0;
  const hasVideo = machinery.videoUrl && machinery.videoUrl.length > 0;
  
  // Combine images and video for unified carousel
  const mediaItems: Array<{ type: 'image' | 'video'; src: string; index: number }> = [];
  if (hasImages && machinery.images) {
    mediaItems.push(...machinery.images.map((img, idx) => ({ type: 'image' as const, src: img, index: idx })));
  }
  if (hasVideo && machinery.videoUrl) {
    mediaItems.push({ type: 'video' as const, src: machinery.videoUrl, index: -1 });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link href="/">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-2" />
              К каталогу
            </Button>
          </Link>
          {isOffline && (
            <Badge variant="secondary" className="gap-1" data-testid="badge-offline">
              <WifiOff className="h-3 w-3" />
              <span>Офлайн режим</span>
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Media Gallery (Images + Video) */}
          <div className="space-y-4">
            {mediaItems.length > 0 ? (
              mediaItems.length === 1 ? (
                <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                  {mediaItems[0].type === 'image' ? (
                    <img
                      src={mediaItems[0].src}
                      alt={machinery.name}
                      className="w-full h-full object-contain"
                      data-testid="img-machinery-detail"
                    />
                  ) : (
                    <VideoPlayer videoUrl={mediaItems[0].src} />
                  )}
                </div>
              ) : (
                <Carousel className="w-full">
                  <CarouselContent>
                    {mediaItems.map((item, index) => (
                      <CarouselItem key={index}>
                        <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                          {item.type === 'image' ? (
                            <img
                              src={item.src}
                              alt={`${machinery.name} - изображение ${item.index + 1}`}
                              className="w-full h-full object-contain"
                              data-testid={`img-machinery-${item.index}`}
                            />
                          ) : (
                            <VideoPlayer videoUrl={item.src} />
                          )}
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious className="left-2" />
                  <CarouselNext className="right-2" />
                </Carousel>
              )
            ) : (
              <div className="aspect-square w-full rounded-lg bg-muted flex items-center justify-center">
                <FileText className="h-24 w-24 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Right: Details */}
          <div className="space-y-6">
            <div>
              <Badge variant="outline" className="mb-3" data-testid="badge-category">
                {machinery.category}
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight mb-4" data-testid="text-machinery-name">
                {machinery.name}
              </h1>

              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${i < machinery.rating ? getRatingColor(machinery.rating) : "text-muted"} ${i < machinery.rating ? "fill-current" : ""}`}
                    />
                  ))}
                </div>
                <span className={`text-lg font-medium ${getRatingColor(machinery.rating)}`} data-testid="text-rating">
                  {machinery.rating === 0 ? "Нет оценки" : `${machinery.rating}/5`}
                </span>
              </div>

              {machinery.price && (
                <div className="mb-6">
                  <span className="text-3xl font-bold" data-testid="text-price">
                    {currencySymbols[(machinery.currency as Currency) || "RUB"]}{machinery.price.toLocaleString('ru-RU')}
                  </span>
                </div>
              )}

              <p className="text-muted-foreground leading-relaxed" data-testid="text-description">
                {machinery.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant={isInCart ? "secondary" : "default"}
                className="flex-1 gap-2"
                onClick={handleAddToCart}
                disabled={isInCart || addToCartMutation.isPending}
                data-testid="button-add-to-cart"
              >
                {isInCart ? (
                  <>
                    <Check className="h-5 w-5" />
                    <span>В корзине</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5" />
                    <span>В корзину</span>
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setInvoiceOpen(true)}
                data-testid="button-request-invoice"
              >
                Запросить счет
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setProposalOpen(true)}
                data-testid="button-request-proposal"
              >
                Запросить КП
              </Button>
            </div>

            {onChatOpen && (
              <Button
                variant="outline"
                onClick={() => onChatOpen({
                  name: machinery.name,
                  price: machinery.price,
                  description: machinery.description,
                  specifications: machinery.specifications,
                  categoryId: machinery.categoryId
                })}
                className="w-full animate-pulse-green gap-2"
                data-testid="button-chat-assistant"
              >
                <MessageCircle className="h-5 w-5" />
                <span>Задать вопрос AI-консультанту</span>
              </Button>
            )}

            <Button
              asChild
              variant="secondary"
              className="w-full gap-2"
              data-testid="button-request-leasing"
            >
              <a
                href="https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI"
                target="_blank"
                rel="noopener noreferrer"
              >
                <CreditCard className="h-5 w-5" />
                <span>Получить расчет лизинга в MAX</span>
              </a>
            </Button>
          </div>
        </div>

        {/* Specifications */}
        {specifications && specifications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Технические характеристики</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed" data-testid="text-specifications">
                  {specifications}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Reviews Section */}
        <Card>
          <CardHeader>
            <CardTitle>Отзывы ({reviews.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Review List */}
            {reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="p-4 rounded-lg bg-muted/50" data-testid={`review-${review.id}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < review.rating ? "text-primary fill-current" : "text-muted"}`}
                        />
                      ))}
                      <span className="text-sm text-muted-foreground ml-2">
                        {review.createdAt && format(new Date(review.createdAt), "dd.MM.yyyy")}
                      </span>
                    </div>
                    <p className="text-sm">{review.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">Пока нет отзывов</p>
            )}

            {/* Add Review Form */}
            <div className="border-t pt-6 space-y-4">
              <h3 className="font-semibold">Оставить отзыв</h3>
              <div className="space-y-2">
                <Label>Оценка</Label>
                <div className="flex gap-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRating(i + 1)}
                      data-testid={`rating-${i + 1}`}
                    >
                      <Star
                        className={`h-6 w-6 cursor-pointer ${i < rating ? "text-primary fill-current" : "text-muted"}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="comment">Комментарий</Label>
                <Textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Поделитесь своим опытом использования этого оборудования (минимум 5 символов)"
                  rows={4}
                  data-testid="input-review-comment"
                />
              </div>
              <Button
                onClick={handleSubmitReview}
                disabled={createReviewMutation.isPending || comment.length < 5}
                data-testid="button-submit-review"
              >
                {createReviewMutation.isPending ? "Отправка..." : "Отправить отзыв"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <RequestInvoiceModal
        open={invoiceOpen}
        onOpenChange={setInvoiceOpen}
        machineryName={machinery.name}
      />
      <RequestProposalModal
        open={proposalOpen}
        onOpenChange={setProposalOpen}
        machineryName={machinery.name}
      />

      {/* Proactive AI Chat Assistant */}
      {onChatOpen && (
        <MachineryProactiveChat
          machinery={machinery}
          onOpenChat={(context) => onChatOpen(context)}
        />
      )}
    </div>
  );
}
