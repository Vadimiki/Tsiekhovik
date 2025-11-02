import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calculator, CreditCard, Wrench, GraduationCap, Headphones, Mail } from "lucide-react";
import { Link } from "wouter";

export function ServicesPage() {
  // Scroll to top on page load (especially important for mobile)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const services = [
    {
      icon: Calculator,
      title: "Калькулятор окупаемости",
      description: "Рассчитайте срок окупаемости оборудования и оцените эффективность инвестиций в ваш бизнес",
      features: [
        "Расчет периода окупаемости",
        "Прогноз прибыли",
        "Анализ ROI",
        "Консультация специалиста",
      ],
      link: "/roi-calculator",
      linkText: "Рассчитать окупаемость",
    },
    {
      icon: CreditCard,
      title: "Лизинг оборудования",
      description: "Приобретайте станки и оборудование в лизинг с минимальными первоначальными вложениями",
      features: [
        "Первый взнос от 10%",
        "Гибкие условия",
        "Быстрое оформление",
        "Налоговые преференции",
      ],
      link: "https://wa.me/79778040433?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20мне%20нужен%20лизинг",
      linkText: "Оформить лизинг",
      isExternal: true,
    },
    {
      icon: Wrench,
      title: "Монтаж и наладка",
      description: "Профессиональная установка, монтаж и настройка промышленного оборудования под ключ",
      features: [
        "Доставка и установка",
        "Настройка оборудования",
        "Пусконаладочные работы",
        "Гарантийное обслуживание",
      ],
      link: "https://wa.me/79180010007?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20нужен%20монтаж%20оборудования",
      linkText: "Заказать монтаж",
      isExternal: true,
    },
    {
      icon: GraduationCap,
      title: "Обучение персонала",
      description: "Комплексное обучение ваших сотрудников работе с новым оборудованием и технологиями",
      features: [
        "Теория и практика",
        "Выездное обучение",
        "Сертификаты",
        "Техническая документация",
      ],
      link: "https://wa.me/79180010007?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20нужно%20обучение%20персонала",
      linkText: "Записаться на обучение",
      isExternal: true,
    },
    {
      icon: Headphones,
      title: "Техническая поддержка",
      description: "Круглосуточная техническая поддержка и сервисное обслуживание вашего оборудования",
      features: [
        "Поддержка 24/7",
        "Плановое ТО",
        "Ремонт и запчасти",
        "Консультации",
      ],
      link: "https://wa.me/79180010007?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20нужна%20техническая%20поддержка",
      linkText: "Получить поддержку",
      isExternal: true,
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold tracking-tight" data-testid="text-page-title">
            Услуги и сервисы
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Полный комплекс услуг по продаже, монтажу и обслуживанию промышленного оборудования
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
                <CardContent className="space-y-4">
                  <ul className="space-y-2">
                    {service.features.map((feature, i) => (
                      <li key={i} className="flex items-center text-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mr-3" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  {service.isExternal ? (
                    <Button asChild className="w-full" data-testid={`button-service-${index}`}>
                      <a href={service.link} target="_blank" rel="noopener noreferrer">
                        {service.linkText}
                      </a>
                    </Button>
                  ) : (
                    <Link href={service.link}>
                      <Button className="w-full" data-testid={`button-service-${index}`}>
                        {service.linkText}
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* CTA Section */}
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="p-8 text-center space-y-4">
            <Mail className="h-12 w-12 mx-auto text-primary" />
            <h2 className="text-3xl font-bold">Нужна консультация?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Свяжитесь с нашими специалистами. Мы поможем подобрать оборудование и рассчитаем оптимальные условия сотрудничества.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
              <Button size="lg" asChild className="animate-pulse-gentle" data-testid="button-contact">
                <a
                  href="https://wa.me/79180010007?text=Я%20пришел%20из%20приложения%20Цеховик%2C%20нужна%20консультация"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Связаться с нами
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild data-testid="button-call-services">
                <a href="tel:+79180010007">
                  Позвонить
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
                title: "Опыт и экспертиза",
                description: "Многолетний опыт работы с промышленным оборудованием",
              },
              {
                title: "Надежность",
                description: "Поставляем только сертифицированное оборудование",
              },
              {
                title: "Полный сервис",
                description: "От подбора до установки, обучения и поддержки",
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
