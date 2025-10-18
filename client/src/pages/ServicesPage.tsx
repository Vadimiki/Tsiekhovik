import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Code, Megaphone, Laptop, TrendingUp, Mail } from "lucide-react";

export function ServicesPage() {
  const services = [
    {
      icon: Laptop,
      title: "Разработка сайтов",
      description: "Создание современных, адаптивных веб-сайтов для вашего бизнеса с учетом всех требований и пожеланий",
      features: [
        "Индивидуальный дизайн",
        "Адаптивная верстка",
        "SEO-оптимизация",
        "Интеграция с CRM",
      ],
    },
    {
      icon: Code,
      title: "Веб-приложения",
      description: "Разработка функциональных веб-приложений на современных технологиях для автоматизации бизнес-процессов",
      features: [
        "Кастомная разработка",
        "Панели управления",
        "API интеграции",
        "Облачные решения",
      ],
    },
    {
      icon: Megaphone,
      title: "Продвижение сайтов",
      description: "Комплексное продвижение в поисковых системах для увеличения посещаемости и конверсии",
      features: [
        "SEO-оптимизация",
        "Контекстная реклама",
        "SMM продвижение",
        "Аналитика и отчеты",
      ],
    },
    {
      icon: TrendingUp,
      title: "Маркетинговые стратегии",
      description: "Разработка эффективных маркетинговых стратегий для роста вашего бизнеса в интернете",
      features: [
        "Анализ конкурентов",
        "Целевая аудитория",
        "Контент-стратегия",
        "Email-маркетинг",
      ],
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold tracking-tight" data-testid="text-page-title">
            Создание сайтов и продвижение
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Профессиональные услуги по разработке веб-сайтов, приложений и digital-маркетингу для роста вашего бизнеса
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="grid-services">
          {services.map((service, index) => {
            const Icon = service.icon;
            return (
              <Card key={index} className="hover-elevate transition-all duration-200" data-testid={`card-service-${index}`}>
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">{service.title}</CardTitle>
                  <CardDescription className="text-base">
                    {service.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {service.features.map((feature, i) => (
                      <li key={i} className="flex items-center text-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mr-3" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* CTA Section */}
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="p-8 text-center space-y-4">
            <Mail className="h-12 w-12 mx-auto text-primary" />
            <h2 className="text-3xl font-bold">Готовы начать проект?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Свяжитесь с нами, чтобы обсудить ваш проект. Мы предложим индивидуальное решение, которое поможет вашему бизнесу расти.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
              <Button size="lg" asChild className="animate-pulse-gentle" data-testid="button-contact">
                <a
                  href="https://wa.me/79180010007?text=Здравствуйте!%20Нам%20требуются%20ваши%20услуги!%20Мы%20пришли%20из%20приложения%20ЦЕХОВИК"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Связаться с нами
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild data-testid="button-portfolio">
                <a
                  href="https://wa.me/79180010007?text=Здравствуйте!%20Нам%20требуются%20ваши%20услуги!%20Мы%20пришли%20из%20приложения%20ЦЕХОВИК"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Посмотреть портфолио
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Why Choose Us */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-center">Почему выбирают нас</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: "Опыт",
                description: "Более 10 лет на рынке разработки и продвижения",
              },
              {
                title: "Качество",
                description: "Используем только современные и проверенные технологии",
              },
              {
                title: "Поддержка",
                description: "Техническая поддержка и сопровождение проектов 24/7",
              },
            ].map((item, index) => (
              <Card key={index} className="text-center" data-testid={`card-benefit-${index}`}>
                <CardHeader>
                  <CardTitle className="text-xl">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
