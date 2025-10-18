import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, MessageSquare } from "lucide-react";
import type { ForumTopic, ForumPost } from "@shared/schema";

export default function ForumTopicPage() {
  const { toast } = useToast();
  const [, params] = useRoute("/forum/:id");
  const [, setLocation] = useLocation();
  const topicId = params?.id;
  const [replyContent, setReplyContent] = useState("");

  // Check authentication
  const { data: user, isLoading: isAuthLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  // Redirect to forum/login if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      toast({
        title: "Требуется авторизация",
        description: "Для доступа к форуму необходимо войти в систему",
        variant: "destructive",
      });
      setLocation("/forum/login");
    }
  }, [user, isAuthLoading, setLocation, toast]);

  const { data: topic } = useQuery<ForumTopic>({
    queryKey: ["/api/forum/topics", topicId],
    enabled: !!topicId && !!user,
  });

  const { data: posts, isLoading } = useQuery<ForumPost[]>({
    queryKey: ["/api/forum/topics", topicId, "posts"],
    queryFn: async () => {
      const response = await fetch(`/api/forum/topics/${topicId}/posts`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch posts");
      return response.json();
    },
    enabled: !!topicId && !!user,
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: { content: string }) => {
      return apiRequest("POST", `/api/forum/topics/${topicId}/posts`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/topics", topicId, "posts"] });
      toast({
        title: "Ответ добавлен",
        description: "Ваше сообщение опубликовано",
      });
      setReplyContent("");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось добавить ответ",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) {
      toast({
        title: "Введите текст",
        description: "Содержание сообщения обязательно",
        variant: "destructive",
      });
      return;
    }
    createPostMutation.mutate({ content: replyContent });
  };

  if (isAuthLoading || !user || !topic) {
    return (
      <div className="container max-w-4xl mx-auto p-6">
        <div className="text-center text-muted-foreground">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/forum">
          <Button variant="outline" size="icon" data-testid="button-back-to-forum">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{topic.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {new Date(topic.createdAt!).toLocaleDateString("ru-RU", {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>

      <Card data-testid="card-topic-content">
        <CardContent className="pt-6">
          <p className="whitespace-pre-wrap">{topic.content}</p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">
          Ответы ({posts?.length || 0})
        </h2>

        {isLoading ? (
          <div className="text-center text-muted-foreground py-8">Загрузка ответов...</div>
        ) : posts && posts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Пока нет ответов</p>
              <p className="text-sm">Будьте первым, кто ответит!</p>
            </CardContent>
          </Card>
        ) : (
          posts?.map((post) => (
            <Card key={post.id} data-testid={`post-card-${post.id}`}>
              <CardHeader>
                <CardDescription>
                  {new Date(post.createdAt!).toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{post.content}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card data-testid="card-reply-form">
        <CardHeader>
          <CardTitle>Добавить ответ</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Напишите ваш ответ..."
              rows={6}
              required
              data-testid="textarea-reply-content"
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={createPostMutation.isPending}
                data-testid="button-submit-reply"
              >
                {createPostMutation.isPending ? "Отправка..." : "Отправить ответ"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
