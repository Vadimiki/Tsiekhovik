import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";
import type { User } from "@shared/schema";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function setupAuth(app: Express) {
  // Detect if running in Replit production deployment
  const isProduction = process.env.REPLIT_DEPLOYMENT === "1" || process.env.NODE_ENV === "production";
  
  // Setup PostgreSQL session store for production
  const PgSession = connectPgSimple(session);
  const sessionStore = isProduction 
    ? new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
      })
    : undefined; // Use default MemoryStore in development
  
  // Session configuration
  app.use(
    session({
      name: "cehovik.sid",
      secret: process.env.SESSION_SECRET || "cehovik-machinery-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        path: "/",
        maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
        httpOnly: true,
        secure: isProduction, // true in production (HTTPS)
        sameSite: "lax",
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  // Passport Local Strategy
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: "Неверное имя пользователя или пароль" });
        }

        const isValid = await verifyPassword(password, user.password);
        if (!isValid) {
          return done(null, false, { message: "Неверное имя пользователя или пароль" });
        }

        // Check if user is blocked
        if (user.blocked) {
          return done(null, false, { message: "Пользователь заблокирован" });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    })
  );

  // Serialize user to session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || null);
    } catch (error) {
      done(error);
    }
  });
}

// Middleware to check if user is authenticated
export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Необходима авторизация" });
}

// Middleware to check if user has specific role
export function hasRole(...roles: string[]) {
  return (req: any, res: any, next: any) => {
    // Debug logging for production
    const isProduction = process.env.REPLIT_DEPLOYMENT === "1";
    if (isProduction) {
      console.log(`[AUTH] ${req.method} ${req.path} - isAuthenticated: ${req.isAuthenticated()}, user: ${req.user ? (req.user as User).username : 'none'}`);
    }
    
    if (!req.isAuthenticated()) {
      console.log(`[AUTH] Unauthorized access attempt to ${req.path}`);
      return res.status(401).json({ error: "Необходима авторизация" });
    }

    const user = req.user as User;
    
    if (!roles.includes(user.role)) {
      console.log(`[AUTH] Insufficient permissions for ${user.username} (${user.role}) - required: ${roles.join(', ')}`);
      return res.status(403).json({ error: "Недостаточно прав доступа" });
    }

    next();
  };
}
