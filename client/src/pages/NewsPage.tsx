import { useQuery } from "@tanstack/react-query";
import { type News } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Newspaper } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export function NewsPage() {
  const { data: news = [], isLoading } = useQuery<News[]>({
    queryKey: ["/api/news"],
  });

  if (isLoading) {
    return (
      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-80 bg-card rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight" data-testid="text-page-title">
            Новости
          </h1>
          <p className="text-muted-foreground mt-2">
            Последние новости и обновления ЦЕХОВИК
          </p>
        </div>

        {news.length === 0 ? (
          <div className="text-center py-12">
            <Newspaper className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg">
              Новости пока не опубликованы
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="grid-news">
            {news.map((item) => (
              <Card key={item.id} className="hover-elevate transition-all duration-200" data-testid={`card-news-${item.id}`}>
                <CardHeader className="space-y-3">
                  {item.imageUrl && (
                    <div className="aspect-video w-full overflow-hidden rounded-md bg-muted -mt-6 -mx-6 mb-2">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        data-testid={`img-news-${item.id}`}
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span data-testid={`date-news-${item.id}`}>
                      {item.publishedAt &&
                        format(new Date(item.publishedAt), "d MMMM yyyy", {
                          locale: ru,
                        })}
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-tight" data-testid={`title-news-${item.id}`}>
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-4" data-testid={`content-news-${item.id}`}>
                    {item.content}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
