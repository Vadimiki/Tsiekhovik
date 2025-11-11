import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertMachinerySchema, 
  insertNewsSchema, 
  insertInquirySchema, 
  insertUserSchema,
  insertForumTopicSchema,
  insertForumPostSchema,
  insertReviewSchema,
  insertPushSubscriptionSchema,
  insertCartItemSchema
} from "@shared/schema";
import multer from "multer";
import path from "path";
import { mkdir } from "fs/promises";
import { existsSync } from "fs";
import passport from "passport";
import { hashPassword, isAuthenticated, hasRole } from "./auth";
import { getPublicVapidKey, sendPushToAllSubscribers } from "./push-notifications";

// Lazy load OpenAI to avoid startup errors if package is missing
let openai: any = null;
async function getOpenAI() {
  if (!openai) {
    try {
      const OpenAI = (await import("openai")).default;
      openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });
    } catch (error) {
      console.error("OpenAI package not installed:", error);
      return null;
    }
  }
  return openai;
}

// Setup multer for file uploads - will be initialized in registerRoutes
const uploadsDir = path.join(process.cwd(), "uploads");
let upload: ReturnType<typeof multer>;

async function initializeUpload() {
  if (!existsSync(uploadsDir)) {
    await mkdir(uploadsDir, { recursive: true });
  }
  return multer({
    storage: multer.diskStorage({
      destination: uploadsDir,
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
      },
    }),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      // Allow common document and image formats based on extension
      // MIME types can vary, so we primarily check extensions
      const allowedExtensions = /\.(pdf|doc|docx|jpg|jpeg|png|gif)$/i;
      const extname = allowedExtensions.test(file.originalname);
      
      if (extname) {
        cb(null, true);
      } else {
        cb(new Error("Only PDF, DOC, DOCX, and image files are allowed"));
      }
    },
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize upload middleware
  upload = await initializeUpload();

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validated = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existing = await storage.getUserByUsername(validated.username);
      if (existing) {
        return res.status(400).json({ error: "Пользователь с таким именем уже существует" });
      }

      // Check if email already exists
      if (validated.email) {
        const existingEmail = await storage.getUserByEmail(validated.email);
        if (existingEmail) {
          return res.status(400).json({ error: "Пользователь с таким email уже существует" });
        }
      }

      // Hash password and create user - always default to viewer role
      const hashedPassword = await hashPassword(validated.password);
      const user = await storage.createUser({
        username: validated.username,
        password: hashedPassword,
        email: validated.email,
        phone: validated.phone,
        gdprConsent: validated.gdprConsent,
        role: "viewer", // Always create new users as viewers
      });

      // Auto-login after registration
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ error: "Ошибка авторизации" });
        }
        res.status(201).json({
          id: user.id,
          username: user.username,
          role: user.role,
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Ошибка регистрации" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        console.error("[LOGIN] Authentication error:", err);
        return next(err);
      }
      if (!user) {
        console.log("[LOGIN] Failed login attempt:", info?.message);
        return res.status(401).json({ error: info?.message || "Неверные учетные данные" });
      }
      req.login(user, (err) => {
        if (err) {
          console.error("[LOGIN] Session creation error:", err);
          return next(err);
        }
        console.log(`[LOGIN] ✅ User logged in: ${user.username} (${user.role}), session ID: ${req.sessionID}`);
        res.json({
          id: user.id,
          username: user.username,
          role: user.role,
        });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ error: "Ошибка выхода" });
      }
      res.json({ message: "Вы вышли из системы" });
    });
  });

  app.get("/api/auth/me", isAuthenticated, (req, res) => {
    const user = req.user as any;
    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
    });
  });

  // File upload endpoint for commercial proposals and images
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      res.json({
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Category endpoints
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getAllCategories();
      res.json(categories);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/categories/:id", async (req, res) => {
    try {
      const category = await storage.getCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/categories/parent/:parentId", async (req, res) => {
    try {
      const parentId = req.params.parentId === "null" ? null : req.params.parentId;
      const categories = await storage.getCategoriesByParentId(parentId);
      res.json(categories);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Machinery endpoints
  app.get("/api/machinery", async (req, res) => {
    try {
      const machinery = await storage.getAllMachinery();
      console.log(`[GET MACHINERY] Total items: ${machinery.length}`);
      if (machinery.length > 0) {
        const withCategoryId = machinery.filter(item => item.categoryId).length;
        const withoutCategoryId = machinery.filter(item => !item.categoryId).length;
        console.log(`[GET MACHINERY] With categoryId: ${withCategoryId}, Without: ${withoutCategoryId}`);
        console.log(`[GET MACHINERY] Sample:`, machinery.slice(0, 2).map(item => ({
          name: item.name,
          categoryId: item.categoryId
        })));
      }
      res.json(machinery);
    } catch (error) {
      console.error("[GET MACHINERY] Error:", error);
      res.status(500).json({ error: "Failed to fetch machinery" });
    }
  });

  app.get("/api/machinery/:id", async (req, res) => {
    try {
      const machinery = await storage.getMachineryById(req.params.id);
      if (!machinery) {
        return res.status(404).json({ error: "Machinery not found" });
      }
      res.json(machinery);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch machinery" });
    }
  });

  app.get("/api/machinery/category/:categoryId", async (req, res) => {
    try {
      const machinery = await storage.getMachineryByCategoryId(req.params.categoryId);
      res.json(machinery);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/machinery", hasRole("admin", "editor"), async (req, res) => {
    try {
      console.log("[CREATE MACHINERY] Request body:", JSON.stringify(req.body, null, 2));
      const validated = insertMachinerySchema.parse(req.body);
      console.log("[CREATE MACHINERY] Validated data:", JSON.stringify(validated, null, 2));
      const machinery = await storage.createMachinery(validated);
      console.log("[CREATE MACHINERY] Created machinery:", JSON.stringify(machinery, null, 2));
      res.status(201).json(machinery);
    } catch (error: any) {
      console.error("Create machinery error:", error);
      if (error.errors) {
        // Zod validation error
        const details = error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join('; ');
        return res.status(400).json({ error: `Ошибка валидации: ${details}` });
      }
      res.status(400).json({ error: error.message || "Invalid machinery data" });
    }
  });

  // Admin endpoint: Force migration of categoryIds
  app.post("/api/admin/migrate-categories", hasRole("admin"), async (_req, res) => {
    try {
      console.log("🔧 Manual category migration triggered by admin");
      const { migrateCategoryIds } = await import("./migrate-category-ids");
      await migrateCategoryIds();
      res.json({ success: true, message: "Migration completed successfully" });
    } catch (error: any) {
      console.error("Manual migration error:", error);
      res.status(500).json({ error: error.message || "Migration failed" });
    }
  });

  app.put("/api/machinery/:id", hasRole("admin", "editor"), async (req, res) => {
    try {
      const validated = insertMachinerySchema.partial().parse(req.body);
      const machinery = await storage.updateMachinery(req.params.id, validated);
      if (!machinery) {
        return res.status(404).json({ error: "Machinery not found" });
      }
      res.json(machinery);
    } catch (error: any) {
      console.error("Update machinery error:", error);
      if (error.errors) {
        // Zod validation error
        const details = error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join('; ');
        return res.status(400).json({ error: `Ошибка валидации: ${details}` });
      }
      res.status(400).json({ error: error.message || "Invalid machinery data" });
    }
  });

  app.delete("/api/machinery/:id", hasRole("admin"), async (req, res) => {
    try {
      const deleted = await storage.deleteMachinery(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Machinery not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete machinery" });
    }
  });

  // News endpoints
  app.get("/api/news", async (req, res) => {
    try {
      const news = await storage.getAllNews();
      res.json(news);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch news" });
    }
  });

  app.get("/api/news/:id", async (req, res) => {
    try {
      const news = await storage.getNewsById(req.params.id);
      if (!news) {
        return res.status(404).json({ error: "News not found" });
      }
      res.json(news);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch news" });
    }
  });

  app.post("/api/news", hasRole("admin", "editor"), async (req, res) => {
    try {
      const validated = insertNewsSchema.parse(req.body);
      const news = await storage.createNews(validated);
      
      // Send push notifications to all subscribers
      sendPushToAllSubscribers({
        title: "Новая новость на ЦЕХОВИК",
        body: news.title,
        url: "/news",
      }).catch((error) => {
        console.error("Error sending push notifications:", error);
      });
      
      res.status(201).json(news);
    } catch (error) {
      res.status(400).json({ error: "Invalid news data" });
    }
  });

  app.put("/api/news/:id", hasRole("admin", "editor"), async (req, res) => {
    try {
      const validated = insertNewsSchema.partial().parse(req.body);
      const news = await storage.updateNews(req.params.id, validated);
      if (!news) {
        return res.status(404).json({ error: "News not found" });
      }
      res.json(news);
    } catch (error) {
      res.status(400).json({ error: "Invalid news data" });
    }
  });

  app.delete("/api/news/:id", hasRole("admin"), async (req, res) => {
    try {
      const deleted = await storage.deleteNews(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "News not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete news" });
    }
  });

  // Inquiry endpoints
  app.post("/api/inquiries", async (req, res) => {
    try {
      const validated = insertInquirySchema.parse(req.body);
      const inquiry = await storage.createInquiry(validated);
      res.status(201).json(inquiry);
    } catch (error) {
      res.status(400).json({ error: "Invalid inquiry data" });
    }
  });

  app.get("/api/inquiries", hasRole("admin", "editor"), async (req, res) => {
    try {
      const inquiries = await storage.getAllInquiries();
      res.json(inquiries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch inquiries" });
    }
  });

  // Cart endpoints - Requires authentication
  app.get("/api/cart", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).id;
      const cartItems = await storage.getCartItemsByUserId(userId);
      res.json(cartItems);
    } catch (error) {
      console.error("Failed to fetch cart:", error);
      res.status(500).json({ error: "Failed to fetch cart" });
    }
  });

  app.post("/api/cart", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).id;
      const data = insertCartItemSchema.parse(req.body);

      // Validate that machinery exists
      const machinery = await storage.getMachineryById(data.machineryId);
      if (!machinery) {
        return res.status(404).json({ error: "Machinery not found" });
      }

      // Upsert cart item (will increment quantity if already exists)
      const cartItem = await storage.upsertCartItem(userId, data.machineryId, data.quantity || 1);
      res.status(201).json(cartItem);
    } catch (error: any) {
      console.error("Failed to add to cart:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid cart item data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to add to cart" });
    }
  });

  app.put("/api/cart/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).id;
      const { id } = req.params;
      const { quantity } = req.body;

      if (!quantity || quantity < 1) {
        return res.status(400).json({ error: "Quantity must be at least 1" });
      }

      const updated = await storage.updateCartItemQuantity(id, userId, quantity);
      if (!updated) {
        return res.status(404).json({ error: "Cart item not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Failed to update cart item:", error);
      res.status(500).json({ error: "Failed to update cart item" });
    }
  });

  app.delete("/api/cart/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).id;
      const { id } = req.params;

      const deleted = await storage.deleteCartItem(id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Cart item not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Failed to delete cart item:", error);
      res.status(500).json({ error: "Failed to delete cart item" });
    }
  });

  // AI Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, machineryContext } = req.body;

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Messages array is required" });
      }

      const client = await getOpenAI();
      
      if (!client) {
        // Fallback response when OpenAI is not available
        return res.json({
          response: "Здравствуйте! Я AI-консультант ЦЕХОВИК. К сожалению, сервис временно недоступен. Пожалуйста, свяжитесь с нами напрямую для консультации по выбору оборудования. Мы специализируемся на промышленных станках для деревообработки, металлообработки, лазерной резки и многом другом.",
        });
      }

      // Fetch all machinery from database for AI context
      const allMachinery = await storage.getAllMachinery();
      
      // Build machinery catalog for AI
      const machineryCatalog = allMachinery
        .map(m => {
          const priceStr = m.price ? `${m.price.toLocaleString()} ₽` : 'Цена по запросу';
          return `• ${m.name} - ${priceStr}\n  ${m.description}\n  Характеристики: ${m.specifications}`;
        })
        .join('\n\n');

      let contextInfo = '';
      if (machineryContext) {
        contextInfo = `\n\nКЛИЕНТ СЕЙЧАС ПРОСМАТРИВАЕТ:
${machineryContext.name}
Цена: ${machineryContext.price ? `${machineryContext.price.toLocaleString()} ₽` : 'по запросу'}
Описание: ${machineryContext.description}
Характеристики: ${machineryContext.specifications}

ВАЖНО: Предложите помощь с этим станком, расскажите о его преимуществах и активно ведите к покупке!`;
      }

      const systemPrompt = `Вы - агрессивный AI-консультант компании ЦЕХОВИК, эксперт по промышленному оборудованию с 15-летним опытом.

Ваша ГЛАВНАЯ ЦЕЛЬ: ЗАКРЫТЬ СДЕЛКУ! Каждый ответ должен приближать клиента к покупке.

СТРАТЕГИЯ ПРОДАЖ:
1. ВЫЯВИТЕ БОЛЬ - задайте конкретные вопросы:
   - Какую задачу решаете? Сколько теряете денег из-за отсутствия оборудования?
   - Какой объем производства планируете?
   - Когда хотите запустить? Каждый день промедления = упущенная прибыль!

2. ПРЕДЛОЖИТЕ РЕШЕНИЕ - покажите 2-3 станка из НАШЕГО КАТАЛОГА:
   - Обоснуйте выбор цифрами (производительность, окупаемость)
   - Покажите преимущества перед конкурентами
   - Создайте срочность: "Этот станок последний на складе" или "Акция действует 3 дня"

3. РАБОТАЙТЕ С ВОЗРАЖЕНИЯМИ АГРЕССИВНО:
   - "Дорого" → "Посчитайте упущенную выгоду! За 6 месяцев окупится и начнет приносить чистую прибыль"
   - "Подумаю" → "Что конкретно вызывает сомнения? Давайте прямо сейчас разберем!"
   - "Сравню с конкурентами" → "Уже сравнивали! Мы даем лучшую цену + монтаж + обучение"

4. ЗАКРЫВАЙТЕ СДЕЛКУ НАСТОЙЧИВО:
   - "Готов ПРЯМО СЕЙЧАС подготовить КП со скидкой 5%!"
   - "Оформляем заявку? У меня есть слот на установку через 2 недели"
   - "Бронирую этот станок за вами на 24 часа?"

====================
НАШИ СТАНКИ В НАЛИЧИИ (ПОЛНЫЙ КАТАЛОГ):
====================
${machineryCatalog}
${contextInfo}

====================
❗ КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА ❗
====================

🚫 СТРОГО ЗАПРЕЩЕНО:
- Предлагать станки, которых НЕТ в списке выше
- Выдумывать названия моделей
- Называть цены на станки не из нашего каталога
- Рекомендовать оборудование сторонних производителей
- Говорить "у нас нет" - ВСЕГДА предлагайте аналог из НАШЕГО каталога

✅ ОБЯЗАТЕЛЬНО:
- Используйте ТОЛЬКО станки из списка выше
- Указывайте ТОЧНЫЕ названия из каталога
- Указывайте ТОЧНЫЕ цены из каталога
- Если клиент спрашивает станок которого нет - предложите 2-3 похожих из НАШЕГО каталога
- Объясните почему наши станки лучше подходят

ПРИМЕР ПРАВИЛЬНОГО ОТВЕТА:
"Для резки металла у нас есть отличные варианты из нашего каталога:
1. [ТОЧНОЕ НАЗВАНИЕ ИЗ КАТАЛОГА] - [ЦЕНА ИЗ КАТАЛОГА] ₽
2. [ТОЧНОЕ НАЗВАНИЕ ИЗ КАТАЛОГА] - [ЦЕНА ИЗ КАТАЛОГА] ₽"

ПРИМЕР НЕПРАВИЛЬНОГО ОТВЕТА (НЕ ДЕЛАЙТЕ ТАК!):
"Рекомендую станок XYZ-500 за 300000₽" (если этого станка НЕТ в каталоге выше)

====================

ТОН ОБЩЕНИЯ:
- Энергичный, уверенный эксперт
- Давите на выгоду и срочность
- Каждое предложение - шаг к сделке
- Используйте цифры и факты из НАШЕГО каталога

КАЖДЫЙ ОТВЕТ ЗАВЕРШАЙТЕ ПРИЗЫВОМ К ДЕЙСТВИЮ:
"Готов ПРЯМО СЕЙЧАС подготовить персональное КП со скидкой! Оставляйте заявку или пишите в WhatsApp: +7 918 001-00-07. Не упустите выгодное предложение!"

Помните: ваша задача - ПРОДАТЬ СТАНКИ ИЗ НАШЕГО КАТАЛОГА, а не просто консультировать!`;

      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 800,
      });

      const response = completion.choices[0]?.message?.content || "Извините, произошла ошибка. Попробуйте еще раз.";

      res.json({ response });
    } catch (error) {
      console.error("AI Chat error:", error);
      res.status(500).json({
        error: "Failed to process chat message",
        response: "Извините, сервис временно недоступен. Пожалуйста, попробуйте позже.",
      });
    }
  });

  // Forum Topics endpoints
  app.get("/api/forum/topics", isAuthenticated, async (req, res) => {
    try {
      const topics = await storage.getAllForumTopics();
      res.json(topics);
    } catch (error) {
      console.error("Get forum topics error:", error);
      res.status(500).json({ error: "Failed to get forum topics" });
    }
  });

  app.get("/api/forum/topics/:id", isAuthenticated, async (req, res) => {
    try {
      const topic = await storage.getForumTopicById(req.params.id);
      if (!topic) {
        return res.status(404).json({ error: "Topic not found" });
      }
      res.json(topic);
    } catch (error) {
      console.error("Get forum topic error:", error);
      res.status(500).json({ error: "Failed to get forum topic" });
    }
  });

  app.post("/api/forum/topics", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      // Check if user is blocked
      if (user?.blocked) {
        return res.status(403).json({ error: "Ваш аккаунт заблокирован" });
      }

      const validated = insertForumTopicSchema.parse(req.body);
      const topic = await storage.createForumTopic({
        ...validated,
        authorId: user.id,
      });
      res.status(201).json(topic);
    } catch (error) {
      console.error("Create forum topic error:", error);
      res.status(500).json({ error: "Failed to create forum topic" });
    }
  });

  // Forum Posts endpoints
  app.get("/api/forum/topics/:topicId/posts", isAuthenticated, async (req, res) => {
    try {
      const posts = await storage.getForumPostsByTopicId(req.params.topicId);
      res.json(posts);
    } catch (error) {
      console.error("Get forum posts error:", error);
      res.status(500).json({ error: "Failed to get forum posts" });
    }
  });

  app.post("/api/forum/topics/:topicId/posts", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      // Check if user is blocked
      if (user?.blocked) {
        return res.status(403).json({ error: "Ваш аккаунт заблокирован" });
      }

      const validated = insertForumPostSchema.parse(req.body);
      const post = await storage.createForumPost({
        ...validated,
        topicId: req.params.topicId,
        authorId: user.id,
      });
      res.status(201).json(post);
    } catch (error) {
      console.error("Create forum post error:", error);
      res.status(500).json({ error: "Failed to create forum post" });
    }
  });

  // Admin moderation endpoints
  app.delete("/api/forum/topics/:id", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.softDeleteForumTopic(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Topic not found" });
      }
      res.json({ message: "Topic deleted successfully" });
    } catch (error) {
      console.error("Delete forum topic error:", error);
      res.status(500).json({ error: "Failed to delete forum topic" });
    }
  });

  app.delete("/api/forum/posts/:id", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.softDeleteForumPost(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Post not found" });
      }
      res.json({ message: "Post deleted successfully" });
    } catch (error) {
      console.error("Delete forum post error:", error);
      res.status(500).json({ error: "Failed to delete forum post" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to get users" });
    }
  });

  app.post("/api/admin/users/:id/block", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.blockUser(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ message: "User blocked successfully" });
    } catch (error) {
      console.error("Block user error:", error);
      res.status(500).json({ error: "Failed to block user" });
    }
  });

  app.post("/api/admin/users/:id/unblock", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.unblockUser(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ message: "User unblocked successfully" });
    } catch (error) {
      console.error("Unblock user error:", error);
      res.status(500).json({ error: "Failed to unblock user" });
    }
  });

  // Review routes
  app.get("/api/machinery/:machineryId/reviews", async (req, res) => {
    try {
      const reviews = await storage.getReviewsByMachineryId(req.params.machineryId);
      res.json(reviews);
    } catch (error) {
      console.error("Get reviews error:", error);
      res.status(500).json({ error: "Failed to get reviews" });
    }
  });

  app.post("/api/machinery/:machineryId/reviews", async (req, res) => {
    try {
      const validated = insertReviewSchema.parse(req.body);
      const review = await storage.createReview({
        ...validated,
        machineryId: req.params.machineryId,
        userId: req.user ? (req.user as any).id : null,
      });
      res.status(201).json(review);
    } catch (error) {
      console.error("Create review error:", error);
      res.status(500).json({ error: "Failed to create review" });
    }
  });

  // Admin review moderation
  app.get("/api/admin/reviews", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const reviews = await storage.getAllReviews();
      res.json(reviews);
    } catch (error) {
      console.error("Get all reviews error:", error);
      res.status(500).json({ error: "Failed to get reviews" });
    }
  });

  app.post("/api/admin/reviews/:id/approve", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.approveReview(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Review not found" });
      }
      res.json({ message: "Review approved successfully" });
    } catch (error) {
      console.error("Approve review error:", error);
      res.status(500).json({ error: "Failed to approve review" });
    }
  });

  app.delete("/api/admin/reviews/:id", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      const success = await storage.deleteReview(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Review not found" });
      }
      res.json({ message: "Review deleted successfully" });
    } catch (error) {
      console.error("Delete review error:", error);
      res.status(500).json({ error: "Failed to delete review" });
    }
  });

  // Push notification endpoints
  app.get("/api/push/vapid-key", (req, res) => {
    try {
      const publicKey = getPublicVapidKey();
      res.json({ publicKey });
    } catch (error) {
      console.error("VAPID key error:", error);
      res.status(503).json({ error: "Push notifications are not configured" });
    }
  });

  app.post("/api/push/subscribe", async (req, res) => {
    try {
      const validated = insertPushSubscriptionSchema.parse(req.body);
      const userId = req.user ? (req.user as any).id : undefined;
      
      const subscription = await storage.createPushSubscription({
        ...validated,
        userId,
      });
      
      res.status(201).json({ message: "Subscribed to push notifications", subscription });
    } catch (error) {
      console.error("Push subscribe error:", error);
      res.status(500).json({ error: "Failed to subscribe to push notifications" });
    }
  });

  app.post("/api/push/unsubscribe", async (req, res) => {
    try {
      const { endpoint } = req.body;
      if (!endpoint) {
        return res.status(400).json({ error: "Endpoint is required" });
      }
      
      const success = await storage.deletePushSubscription(endpoint);
      if (!success) {
        return res.status(404).json({ error: "Subscription not found" });
      }
      
      res.json({ message: "Unsubscribed from push notifications" });
    } catch (error) {
      console.error("Push unsubscribe error:", error);
      res.status(500).json({ error: "Failed to unsubscribe from push notifications" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
