import {
  type User,
  type InsertUser,
  type Machinery,
  type InsertMachinery,
  type News,
  type InsertNews,
  type Inquiry,
  type InsertInquiry,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Machinery
  getAllMachinery(): Promise<Machinery[]>;
  getMachineryById(id: string): Promise<Machinery | undefined>;
  getMachineryByCategory(category: string): Promise<Machinery[]>;
  createMachinery(machinery: InsertMachinery): Promise<Machinery>;
  updateMachinery(id: string, machinery: Partial<InsertMachinery>): Promise<Machinery | undefined>;
  deleteMachinery(id: string): Promise<boolean>;

  // News
  getAllNews(): Promise<News[]>;
  getNewsById(id: string): Promise<News | undefined>;
  createNews(news: InsertNews): Promise<News>;
  updateNews(id: string, news: Partial<InsertNews>): Promise<News | undefined>;
  deleteNews(id: string): Promise<boolean>;

  // Inquiries
  getAllInquiries(): Promise<Inquiry[]>;
  createInquiry(inquiry: InsertInquiry): Promise<Inquiry>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private machinery: Map<string, Machinery>;
  private news: Map<string, News>;
  private inquiries: Map<string, Inquiry>;

  constructor() {
    this.users = new Map();
    this.machinery = new Map();
    this.news = new Map();
    this.inquiries = new Map();

    // Seed initial data
    this.seedInitialData();
  }

  private seedInitialData() {
    // Sample machinery
    const sampleMachinery: Array<Omit<Machinery, "id">> = [
      {
        name: "Фрезерный станок с ЧПУ 3040",
        category: "ДЕРЕВООБРАБАТЫВАЮЩИЕ СТАНКИ",
        description: "Компактный фрезерный станок с ЧПУ для обработки дерева, пластика и легких металлов. Идеален для малого бизнеса и мастерских.",
        specifications: JSON.stringify({
          "Рабочая область": "300x400x50 мм",
          "Мощность шпинделя": "800 Вт",
          "Точность": "0.05 мм",
          "Интерфейс": "USB, Mach3",
        }),
        rating: 5,
        price: 125000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
      {
        name: "Токарный станок 1К62",
        category: "СТАНКИ ДЛЯ МЕТАЛЛООБРАБОТКИ",
        description: "Универсальный токарный станок для обработки металлов. Высокая точность и надежность.",
        specifications: JSON.stringify({
          "Расстояние между центрами": "1000 мм",
          "Диаметр обработки": "400 мм",
          "Мощность": "4 кВт",
          "Количество скоростей": "22",
        }),
        rating: 4,
        price: 450000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
      {
        name: "Лазерный гравер CO2 60W",
        category: "ЛАЗЕРНЫЕ СТАНКИ",
        description: "Профессиональный лазерный гравер для резки и гравировки дерева, акрила, кожи, ткани.",
        specifications: JSON.stringify({
          "Мощность лазера": "60 Вт",
          "Рабочая область": "600x400 мм",
          "Скорость резки": "до 500 мм/с",
          "Программное обеспечение": "RDWorks, LaserCAD",
        }),
        rating: 5,
        price: 280000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
      {
        name: "Ленточная пила для мяса",
        category: "ЛЕНТОЧНО-ПИЛЬНЫЕ СТАНКИ ДЛЯ МЯСА И РЫБЫ",
        description: "Промышленная ленточная пила для разделки мяса и рыбы. Нержавеющая сталь.",
        specifications: JSON.stringify({
          "Высота реза": "250 мм",
          "Длина полотна": "2210 мм",
          "Мощность": "1.5 кВт",
          "Материал": "Нержавеющая сталь AISI 304",
        }),
        rating: 4,
        price: 95000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
      {
        name: "Форматно-раскроечный станок",
        category: "СТАНКИ ДЛЯ ПРОИЗВОДСТВА МЕБЕЛИ",
        description: "Профессиональный форматно-раскроечный станок для производства мебели. Высокая точность раскроя.",
        specifications: JSON.stringify({
          "Длина реза": "3200 мм",
          "Высота пропила": "120 мм",
          "Мощность основного двигателя": "5.5 кВт",
          "Диаметр пилы": "350 мм",
        }),
        rating: 5,
        price: 620000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
      {
        name: "Покрасочная камера SPK-8",
        category: "ПОКРАСОЧНЫЕ КАМЕРЫ",
        description: "Профессиональная покрасочная камера с системой фильтрации и освещением.",
        specifications: JSON.stringify({
          "Размеры камеры": "8x4x3 м",
          "Мощность вентилятора": "7.5 кВт",
          "Освещение": "8x40 Вт",
          "Система фильтрации": "Трехступенчатая",
        }),
        rating: 4,
        price: 890000,
        imageUrl: null,
        proposalUrl: null,
        createdAt: new Date(),
      },
    ];

    sampleMachinery.forEach((data) => {
      const id = randomUUID();
      this.machinery.set(id, { ...data, id });
    });

    // Sample news
    const sampleNews: Array<Omit<News, "id">> = [
      {
        title: "Новое поступление станков с ЧПУ",
        content: "В наш каталог добавлены новые модели фрезерных и токарных станков с ЧПУ последнего поколения. Повышенная точность, надежность и производительность. Специальные цены на первую партию!",
        imageUrl: null,
        publishedAt: new Date(),
      },
      {
        title: "Скидки на лазерное оборудование до 15%",
        content: "Только в этом месяце - специальные условия на лазерные граверы и резаки. Скидки до 15% на весь ассортимент лазерного оборудования. Успейте оформить заказ!",
        imageUrl: null,
        publishedAt: new Date(Date.now() - 86400000 * 2), // 2 days ago
      },
      {
        title: "Запуск нового производства",
        content: "STQ расширяет производственные мощности. Новый цех по производству деревообрабатывающего оборудования позволит нам предложить еще более выгодные цены нашим клиентам.",
        imageUrl: null,
        publishedAt: new Date(Date.now() - 86400000 * 7), // 7 days ago
      },
    ];

    sampleNews.forEach((data) => {
      const id = randomUUID();
      this.news.set(id, { ...data, id });
    });
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Machinery
  async getAllMachinery(): Promise<Machinery[]> {
    return Array.from(this.machinery.values()).sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category, 'ru');
      }
      return b.rating - a.rating; // Higher rating first
    });
  }

  async getMachineryById(id: string): Promise<Machinery | undefined> {
    return this.machinery.get(id);
  }

  async getMachineryByCategory(category: string): Promise<Machinery[]> {
    return Array.from(this.machinery.values())
      .filter((m) => m.category === category)
      .sort((a, b) => b.rating - a.rating);
  }

  async createMachinery(insertMachinery: InsertMachinery): Promise<Machinery> {
    const id = randomUUID();
    const machinery: Machinery = {
      ...insertMachinery,
      id,
      createdAt: new Date(),
    };
    this.machinery.set(id, machinery);
    return machinery;
  }

  async updateMachinery(
    id: string,
    updates: Partial<InsertMachinery>,
  ): Promise<Machinery | undefined> {
    const existing = this.machinery.get(id);
    if (!existing) return undefined;

    const updated: Machinery = {
      ...existing,
      ...updates,
    };
    this.machinery.set(id, updated);
    return updated;
  }

  async deleteMachinery(id: string): Promise<boolean> {
    return this.machinery.delete(id);
  }

  // News
  async getAllNews(): Promise<News[]> {
    return Array.from(this.news.values()).sort((a, b) => {
      const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return dateB - dateA; // Most recent first
    });
  }

  async getNewsById(id: string): Promise<News | undefined> {
    return this.news.get(id);
  }

  async createNews(insertNews: InsertNews): Promise<News> {
    const id = randomUUID();
    const news: News = {
      ...insertNews,
      id,
      publishedAt: new Date(),
    };
    this.news.set(id, news);
    return news;
  }

  async updateNews(
    id: string,
    updates: Partial<InsertNews>,
  ): Promise<News | undefined> {
    const existing = this.news.get(id);
    if (!existing) return undefined;

    const updated: News = {
      ...existing,
      ...updates,
    };
    this.news.set(id, updated);
    return updated;
  }

  async deleteNews(id: string): Promise<boolean> {
    return this.news.delete(id);
  }

  // Inquiries
  async getAllInquiries(): Promise<Inquiry[]> {
    return Array.from(this.inquiries.values()).sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA; // Most recent first
    });
  }

  async createInquiry(insertInquiry: InsertInquiry): Promise<Inquiry> {
    const id = randomUUID();
    const inquiry: Inquiry = {
      ...insertInquiry,
      id,
      createdAt: new Date(),
    };
    this.inquiries.set(id, inquiry);
    return inquiry;
  }
}

export const storage = new MemStorage();
