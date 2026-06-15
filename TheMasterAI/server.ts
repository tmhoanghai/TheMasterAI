import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const usersFile = path.join(process.cwd(), 'users.json');
  const fs = await import('fs/promises');

  const loadUsers = async () => {
    try {
      const data = await fs.readFile(usersFile, 'utf8');
      return JSON.parse(data);
    } catch {
      return {};
    }
  };

  const saveUsers = async (users: any) => {
    await fs.writeFile(usersFile, JSON.stringify(users, null, 2));
  };

  // API Routes
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    
    // Admin Check (Hạt nhân bảo mật)
    const AD_EMAIL = Buffer.from("dG1ob2FuZ2hhaTJAZ21haWwuY29t", 'base64').toString(); // tmhoanghai2@gmail.com
    const AD_PASS = Buffer.from("aHVlNzk1MzIx", 'base64').toString(); // hue795321

    if (email === AD_EMAIL && password === AD_PASS) {
      return res.json({ 
        user: { 
          email: AD_EMAIL, 
          username: "TM_Kingreal", 
          role: "admin" 
        } 
      });
    }

    const users = await loadUsers();
    const user = users[email];

    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Email hoặc mật khẩu không chính xác. Vui lòng đăng ký nếu chưa có tài khoản." });
    }

    res.json({ 
      user: { 
        email, 
        username: user.username, 
        role: "user" 
      } 
    });
  });

  app.post("/api/auth/signup", async (req, res) => {
    const { email, username, password } = req.body;
    
    const users = await loadUsers();
    if (users[email]) {
      return res.status(400).json({ error: "Email đã được đăng ký." });
    }

    users[email] = { username, password };
    await saveUsers(users);

    res.json({ 
      user: { 
        email, 
        username, 
        role: "user" 
      } 
    });
  });

  app.post("/api/generate-image", async (req, res) => {
    const { prompt } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: "Thiếu prompt mô tả ảnh." });
    }

    try {
      // Mocking Nano Banana API logic
      // In a real implementation with a key:
      // const response = await fetch('https://api.nanobananaapi.ai/v1/generate', { ... });
      
      // Fallback: Using a stylized placeholder for now since we don't have the key
      // but the architecture is ready.
      const seed = Math.floor(Math.random() * 1000000);
      const imageUrl = `https://picsum.photos/seed/${seed}/1024/1024`;
      
      res.json({ imageUrl });
    } catch (error: any) {
      console.error("Nano Banana Error:", error);
      res.status(500).json({ error: "Lỗi kết nối với Nano Banana." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ShadowBrain Kernel running on http://localhost:${PORT}`);
  });
}

startServer();
