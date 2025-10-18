import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { type Machinery } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { RequestInvoiceModal } from "@/components/RequestInvoiceModal";
import { RequestProposalModal } from "@/components/RequestProposalModal";
import { ArrowLeft, Download, FileText, Star, Play } from "lucide-react";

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

export function MachineryDetailPage() {
  const { id } = useParams();
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);

  const { data: machinery, isLoading } = useQuery<Machinery>({
    queryKey: ["/api/machinery", id],
  });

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
          <h2 className="text-2xl font-bold mb-4">Станок не найден</h2>
          <Link href="/">
            <Button>Вернуться к каталогу</Button>
          </Link>
        </div>
      </div>
    );
  }

  const specifications = machinery.specifications
    ? JSON.parse(machinery.specifications)
    : {};

  const getRatingColor = (rating: number) => {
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
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />
            К каталогу
          </Button>
        </Link>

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
                      className="w-full h-full object-cover"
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
                              className="w-full h-full object-cover"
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
                  {machinery.rating}/5
                </span>
              </div>

              {machinery.price && (
                <div className="mb-6">
                  <span className="text-3xl font-bold" data-testid="text-price">
                    {machinery.price.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              )}

              <p className="text-muted-foreground leading-relaxed" data-testid="text-description">
                {machinery.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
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
                Запросить коммерческое предложение
              </Button>
            </div>
          </div>
        </div>

        {/* Specifications */}
        {Object.keys(specifications).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Технические характеристики</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(specifications).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between items-start p-3 rounded-md bg-muted/50"
                    data-testid={`spec-${key}`}
                  >
                    <span className="font-medium text-sm">{key}</span>
                    <span className="text-sm text-muted-foreground text-right ml-4">
                      {String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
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
    </div>
  );
}
