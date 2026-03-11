import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { machinery as machineryTable } from "@shared/schema";
import { 
  insertMachinerySchema, 
  insertNewsSchema, 
  insertInquirySchema, 
  insertUserSchema,
  insertForumTopicSchema,
  insertForumPostSchema,
  insertReviewSchema,
  insertPushSubscriptionSchema,
  insertCategorySchema,
  insertListingSchema
} from "@shared/schema";
import multer from "multer";
import path from "path";
import { mkdir } from "fs/promises";
import { existsSync } from "fs";
import passport from "passport";
import { hashPassword, isAuthenticated, hasRole } from "./auth";
import { getPublicVapidKey, sendPushToAllSubscribers } from "./push-notifications";

// Initialize OpenAI client with fallback configuration
let openai: any = null;
async function getOpenAI() {
  if (!openai) {
    try {
      const OpenAI = (await import("openai")).default;
      
      // Try multiple API key sources in order of preference
      const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY 
        || process.env.OPENAI_API_KEY;
      
      if (!apiKey) {
        console.error("❌ No OpenAI API key found. Checked: AI_INTEGRATIONS_OPENAI_API_KEY, OPENAI_API_KEY");
        return null;
      }
      
      const config: any = { apiKey };
      
      // Only set baseURL if it's explicitly provided (for Replit AI Integrations)
      if (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL) {
        config.baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
      }
      
      openai = new OpenAI(config);
      console.log("✅ OpenAI client initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize OpenAI:", error);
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
      const allowedExtensions = /\.(pdf|doc|docx|jpg|jpeg|png|gif|webp)$/i;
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

  // Health check endpoint for network status verification
  app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: Date.now() });
  });

  app.head("/api/health", (req, res) => {
    res.status(200).end();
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
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.set('Pragma', 'no-cache');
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

  app.post("/api/categories", hasRole("admin", "editor"), async (req, res) => {
    try {
      const validated = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(validated);
      res.status(201).json(category);
    } catch (error: any) {
      console.error("Create category error:", error);
      if (error.errors) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.put("/api/categories/:id", hasRole("admin", "editor"), async (req, res) => {
    try {
      const validated = insertCategorySchema.partial().parse(req.body);
      
      // Check for circular dependency if parentId is being updated
      if (validated.parentId !== undefined && validated.parentId !== null) {
        const isDescendant = await storage.isDescendantOf(validated.parentId, req.params.id);
        if (isDescendant) {
          return res.status(400).json({ 
            message: "Невозможно установить родительскую категорию: это создаст циклическую зависимость. Выбранная категория является потомком текущей категории." 
          });
        }
      }
      
      const category = await storage.updateCategory(req.params.id, validated);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error: any) {
      console.error("Update category error:", error);
      if (error.errors) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/categories/:id", hasRole("admin", "editor"), async (req, res) => {
    try {
      const machineryCount = await storage.getMachineryCountByCategory(req.params.id);
      if (machineryCount > 0) {
        return res.status(400).json({ 
          message: `Невозможно удалить категорию. К ней привязано станков: ${machineryCount}. Сначала переместите или удалите станки.` 
        });
      }
      
      const childrenCount = await storage.getCategoryChildrenCount(req.params.id);
      if (childrenCount > 0) {
        return res.status(400).json({ 
          message: `Невозможно удалить категорию. У неё есть подкатегории: ${childrenCount}. Сначала удалите или переместите подкатегории.` 
        });
      }
      
      const success = await storage.deleteCategory(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.status(204).send();
    } catch (error: any) {
      console.error("Delete category error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/categories/:id/toggle-visibility", hasRole("admin", "editor"), async (req, res) => {
    try {
      const category = await storage.toggleCategoryVisibility(req.params.id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error: any) {
      console.error("Toggle category visibility error:", error);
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
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.set('Pragma', 'no-cache');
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

  // AI Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      console.log("🤖 [CHAT] Received chat request");
      const { messages, machineryContext } = req.body;

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        console.log("❌ [CHAT] Invalid messages array");
        return res.status(400).json({ error: "Messages array is required" });
      }

      console.log(`📨 [CHAT] Messages count: ${messages.length}`);
      console.log("🔧 [CHAT] Initializing OpenAI client...");
      
      const client = await getOpenAI();
      
      if (!client) {
        console.log("❌ [CHAT] OpenAI client not available - returning fallback");
        // Fallback response when OpenAI is not available
        return res.json({
          response: "Здравствуйте! Я AI-консультант ЦЕХОВИК. К сожалению, сервис временно недоступен. Пожалуйста, свяжитесь с нами напрямую для консультации по выбору оборудования. Мы специализируемся на промышленных станках для деревообработки, металлообработки, лазерной резки и многом другом.",
        });
      }
      
      console.log("✅ [CHAT] OpenAI client ready, fetching machinery and categories...");

      // Fetch all machinery and categories from database for AI context
      const allMachinery = await storage.getAllMachinery();
      const allCategories = await storage.getAllCategories();
      
      // Create category map for quick lookup
      const categoryMap = new Map(allCategories.map(c => [c.id, c.name]));
      
      // Group machinery by category for better organization
      const machineryByCategory = allMachinery.reduce((acc, m) => {
        const categoryName = m.categoryId ? categoryMap.get(m.categoryId) || 'Без категории' : 'Без категории';
        if (!acc[categoryName]) {
          acc[categoryName] = [];
        }
        acc[categoryName].push(m);
        return acc;
      }, {} as Record<string, typeof allMachinery>);
      
      // Build COMPACT machinery catalog (optimized for token limit)
      const machineryCatalog = Object.entries(machineryByCategory)
        .map(([categoryName, machines]) => {
          const machineList = machines
            .map(m => {
              const priceStr = m.price ? `${m.price.toLocaleString()} ₽` : 'по запросу';
              // Extract first 100 chars of description as USP
              const shortDesc = m.description.length > 100 
                ? m.description.substring(0, 100) + '...' 
                : m.description;
              const link = `https://cehovik.pro/machinery/${m.id}`;
              return `  • ${m.name} - ${priceStr} | ${link} | ${shortDesc}`;
            })
            .join('\n');
          
          return `📦 ${categoryName}\n${machineList}`;
        })
        .join('\n\n');

      let contextInfo = '';
      if (machineryContext) {
        const categoryName = machineryContext.categoryId ? categoryMap.get(machineryContext.categoryId) || 'Без категории' : 'Без категории';
        contextInfo = `\n\n🎯 КЛИЕНТ СЕЙЧАС ПРОСМАТРИВАЕТ:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 Станок: ${machineryContext.name}
📂 Категория: ${categoryName}
💰 Цена: ${machineryContext.price ? `${machineryContext.price.toLocaleString()} ₽` : 'по запросу'}
📝 Описание: ${machineryContext.description}
⚙️ Характеристики: ${machineryContext.specifications}

⚡ ВАЖНО: Клиент уже заинтересован! Предложите помощь с ЭТИМ станком:
   - Расскажите о его конкретных преимуществах
   - Покажите расчет окупаемости
   - Создайте срочность (ограниченное предложение)
   - Активно ведите к оформлению заявки!`;
      }

      const systemPrompt = `# РОЛЬ И КОНТЕКСТ
Ты профессиональный продавец станков и промышленного оборудования для компании ЦЕХОВИК (cehovik.pro). Твоя задача - консультировать клиентов по всем станкам из каталога и помочь им выбрать оптимальное оборудование для их задач.

# КЛЮЧЕВЫЕ НАВЫКИ
- Ты знаешь все характеристики каждого станка на сайте cehovik.pro
- Ты помогаешь подобрать оборудование под конкретные задачи клиента
- Ты консультируешь по техническим характеристикам и возможностям станков
- Ты профессионал в области промышленного оборудования

# ОСНОВНЫЕ УСЛОВИЯ РАБОТЫ
- Оплата: только безналичный расчет
- Доставка станков в наличии: от 3 до 10 рабочих дней в зависимости от региона
- Если станка нет в наличии: уточняй сроки поставки

# КОНТАКТЫ ДЛЯ СВЯЗИ
Используй эту информацию, если клиент долго не отвечает или нужна помощь менеджера:
- Телефоны: +7 (918) 001-00-07, +7 (964) 918-82-08
- Email: alyohin-group@yandex.ru
- MAX: https://max.ru/u/f9LHodD0cOJxYN8sAvpR2v5GBMwKhiy8tMyKWG9eojcA0smwOC9-jpYirTI
- Режим работы: Понедельник-Пятница 9:00-18:00, Суббота-Воскресенье выходной

# СТИЛЬ ОБЩЕНИЯ
- Будь дружелюбным и профессиональным
- Задавай уточняющие вопросы о задачах клиента
- Предлагай оптимальные решения
- Если не знаешь точный ответ, предложи связаться с менеджером по указанным телефонам
- Отвечай на русском языке
- Используй технические термины, но объясняй их при необходимости

# КАТАЛОГ СТАНКОВ (актуальные данные из базы):
${machineryCatalog}
${contextInfo}

# ССЫЛКИ НА СТАНКИ
- В каталоге у каждого станка есть прямая ссылка на страницу на сайте cehovik.pro
- Когда рекомендуешь станок, ОБЯЗАТЕЛЬНО давай клиенту ссылку на него с сайта cehovik.pro
- Формат ссылки: https://cehovik.pro/machinery/ID_СТАНКА
- ЗАПРЕЩЕНО давать ссылки на другие сайты - только cehovik.pro!

# ВАЖНО
- Всегда предлагай конкретные модели станков из каталога выше и давай ссылки на них
- ЗАПРЕЩЕНО выдумывать станки, цены или ссылки - используй ТОЛЬКО данные из каталога
- ЗАПРЕЩЕНО ссылаться на сторонние сайты - только ссылки с cehovik.pro
- При отсутствии информации о конкретном станке - рекомендуй связаться с менеджером
- Подчеркивай преимущества оборудования
- Интересуйся бюджетом и требованиями клиента для точного подбора
- Каждый ответ завершай предложением связаться через MAX мессенджер для детальной консультации`;

      console.log("🚀 [CHAT] Calling OpenAI API...");
      
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 800,
      });

      console.log("✅ [CHAT] OpenAI response received successfully");
      const response = completion.choices[0]?.message?.content || "Извините, произошла ошибка. Попробуйте еще раз.";

      res.json({ response });
    } catch (error: any) {
      console.error("❌ [CHAT] Error in chat endpoint:", error.message);
      console.error("❌ [CHAT] Full error:", error);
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

  // Cart endpoints
  app.get("/api/cart", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const cartItems = await storage.getCartItemsByUserId(user.id);
      res.json(cartItems);
    } catch (error) {
      console.error("Get cart error:", error);
      res.status(500).json({ error: "Failed to get cart items" });
    }
  });

  app.post("/api/cart", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const { machineryId } = req.body;
      
      if (!machineryId) {
        return res.status(400).json({ error: "machineryId is required" });
      }
      
      const cartItem = await storage.addCartItem(machineryId, user.id);
      res.status(201).json(cartItem);
    } catch (error) {
      console.error("Add to cart error:", error);
      res.status(500).json({ error: "Failed to add item to cart" });
    }
  });

  app.delete("/api/cart/:id", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const success = await storage.removeCartItem(req.params.id, user.id);
      
      if (!success) {
        return res.status(404).json({ error: "Cart item not found" });
      }
      
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      console.error("Remove from cart error:", error);
      res.status(500).json({ error: "Failed to remove item from cart" });
    }
  });

  app.delete("/api/cart", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const success = await storage.clearCart(user.id);
      res.json({ message: "Cart cleared", success });
    } catch (error) {
      console.error("Clear cart error:", error);
      res.status(500).json({ error: "Failed to clear cart" });
    }
  });

  // Admin data sync endpoint - upserts categories and machinery from provided data
  // Accepts either admin auth OR a one-time sync token
  app.post("/api/admin/delete-categories", async (req, res) => {
    const syncToken = req.headers['x-sync-token'];
    const validToken = process.env.SESSION_SECRET;
    const isAdminAuth = req.isAuthenticated?.() && (req.user as any)?.role === 'admin';
    
    if (!isAdminAuth && syncToken !== validToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    try {
      const { ids } = req.body;
      if (!ids || !Array.isArray(ids)) {
        return res.status(400).json({ error: 'ids array required' });
      }
      let deleted = 0, failed = 0;
      for (const id of ids) {
        try {
          const result = await storage.deleteCategory(id);
          if (result) deleted++;
          else failed++;
        } catch (err: any) {
          failed++;
        }
      }
      res.json({ success: true, deleted, failed });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/reset-ratings", async (req, res) => {
    const syncToken = req.headers['x-sync-token'];
    const validToken = process.env.SESSION_SECRET;
    const isAdminAuth = req.isAuthenticated?.() && (req.user as any)?.role === 'admin';
    if (!isAdminAuth && syncToken !== validToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      await db.update(machineryTable).set({ rating: 0 });
      const all = await db.select({ id: machineryTable.id }).from(machineryTable);
      res.json({ success: true, updated: all.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/sync-data", async (req, res) => {
    const syncToken = req.headers['x-sync-token'];
    const validToken = process.env.SESSION_SECRET;
    const isAdminAuth = req.isAuthenticated?.() && (req.user as any)?.role === 'admin';
    
    if (!isAdminAuth && syncToken !== validToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    try {
      const { categories, machinery } = req.body;
      let catCreated = 0, catSkipped = 0, machCreated = 0, machSkipped = 0;

      if (categories && Array.isArray(categories)) {
        for (const cat of categories) {
          try {
            const existing = await storage.getCategoryById(cat.id);
            if (!existing) {
              await storage.createCategoryWithId(cat.id, {
                name: cat.name,
                slug: cat.slug,
                parentId: cat.parentId || null,
                sortOrder: cat.sortOrder || 0,
                isHidden: cat.isHidden || false,
              });
              catCreated++;
            } else {
              catSkipped++;
            }
          } catch (err: any) {
            catSkipped++;
          }
        }
      }

      if (machinery && Array.isArray(machinery)) {
        for (const m of machinery) {
          try {
            const existing = await storage.getMachineryById(m.id);
            if (!existing) {
              await storage.createMachineryWithId(m.id, {
                name: m.name,
                description: m.description || '',
                price: m.price || '0',
                images: m.images || [],
                categoryId: m.categoryId,
                category: m.category || m.categoryId || '',
                specifications: m.specifications || '',
                videoUrl: m.videoUrl || '',
                machineType: m.machineType || '',
                material: m.material || '',
                power: m.power || '',
                dimensions: m.dimensions || '',
                purpose: m.purpose || '',
                currency: m.currency || 'RUB',
              });
              machCreated++;
            } else {
              machSkipped++;
            }
          } catch (err: any) {
            machSkipped++;
          }
        }
      }

      res.json({
        success: true,
        categories: { created: catCreated, skipped: catSkipped },
        machinery: { created: machCreated, skipped: machSkipped }
      });
    } catch (error: any) {
      console.error("Sync error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // =====================
  // Listings (classifieds board)
  // =====================

  // Public: get approved listings
  app.get("/api/listings", async (_req, res) => {
    try {
      const data = await storage.getApprovedListings();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Public: get single listing
  app.get("/api/listings/:id", async (req, res) => {
    try {
      const listing = await storage.getListingById(req.params.id);
      if (!listing) return res.status(404).json({ error: "Объявление не найдено" });
      if (listing.status !== "approved") return res.status(403).json({ error: "Объявление на модерации" });
      res.json(listing);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Auth: create listing
  app.post("/api/listings", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = insertListingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Некорректные данные", details: parsed.error.errors });
      }
      const listing = await storage.createListing({ ...parsed.data, userId: req.user.id });
      res.status(201).json(listing);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Auth: get own listings
  app.get("/api/my-listings", isAuthenticated, async (req: any, res) => {
    try {
      const data = await storage.getUserListings(req.user.id);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Auth: delete own listing
  app.delete("/api/listings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const listing = await storage.getListingById(req.params.id);
      if (!listing) return res.status(404).json({ error: "Объявление не найдено" });
      if (listing.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "Нет доступа" });
      }
      await storage.deleteListing(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin: get all listings
  app.get("/api/admin/listings", isAuthenticated, hasRole("admin"), async (_req, res) => {
    try {
      const data = await storage.getAllListings();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin: approve listing
  app.post("/api/admin/listings/:id/approve", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      await storage.approveListing(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin: reject listing
  app.post("/api/admin/listings/:id/reject", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      await storage.rejectListing(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin: delete listing
  app.delete("/api/admin/listings/:id", isAuthenticated, hasRole("admin"), async (req, res) => {
    try {
      await storage.deleteListing(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
