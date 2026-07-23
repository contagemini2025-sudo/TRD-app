import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

const WORLDCOIN_API_KEY = process.env.WORLDCOIN_API_KEY || "api_a2V5XzJjOTRiNThiY2E0NTk4YjEwMDZkMzE4YTQyMWIzNjE2OnNrX2E3NjI5NzU1NDhmZWYzODM4NTNiZWZmMTZkYjRkNjMzMGY2MzBiYzhiZWVlYTM1NQ";
const APP_ID = "app_8e458f6efb5bcdcea65d4a80e77be3bd";
const RP_ID = "rp_fdabe5396011283f";

// --- Mock Database ---
type User = {
  id: string; // e.g., "world_id_123"
  balance_wld: number;
  tickets: Record<string, number>; // raffle_id -> count
};

type Raffle = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  ticketPriceWld: number;
  totalTicketsSold: number;
  endDate: string;
  prizeValue: string;
  status: "active" | "ended";
  winner?: string;
};

const users: Record<string, User> = {};

const allRaffles: Record<string, Raffle> = {
  "raffle_1": {
    id: "raffle_1",
    title: "1 ETH Mega Draw",
    description: "Enter to win 1 Ethereum! Proved humans only.",
    imageUrl: "https://images.unsplash.com/photo-1622630998477-20aa696ecb05?q=80&w=2746&auto=format&fit=crop",
    ticketPriceWld: 5,
    totalTicketsSold: 124,
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    prizeValue: "1 ETH",
    status: "active",
  },
  "raffle_2": {
    id: "raffle_2",
    title: "Worldcoin Merch Bundle",
    description: "Exclusive hoodie, cap, and hardware wallet.",
    imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=2787&auto=format&fit=crop",
    ticketPriceWld: 1,
    totalTicketsSold: 56,
    endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    prizeValue: "$200 Value",
    status: "active",
  },
  "raffle_3": {
    id: "raffle_3",
    title: "100 WLD Genesis Drop",
    description: "The very first Worldchain raffle.",
    imageUrl: "https://images.unsplash.com/photo-1639762681485-074b7f4ec051?q=80&w=2832&auto=format&fit=crop",
    ticketPriceWld: 2,
    totalTicketsSold: 450,
    endDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    prizeValue: "100 WLD",
    status: "ended",
    winner: "world_id_7a9f2b3e1",
  },
  "raffle_4": {
    id: "raffle_4",
    title: "Rare Orb NFT",
    description: "An exclusive Orb NFT on Worldchain.",
    imageUrl: "https://images.unsplash.com/photo-1644361566696-3d442b5b482a?q=80&w=2832&auto=format&fit=crop",
    ticketPriceWld: 3,
    totalTicketsSold: 180,
    endDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    prizeValue: "Orb NFT",
    status: "ended",
    winner: "world_id_8c1d5a9b2",
  }
};

// --- API Routes ---

// Get rp_context for IDKit
app.post("/api/rp-context", async (req, res) => {
  const { action } = req.body;
  try {
    const response = await fetch(`https://developer.world.org/api/v4/proof-context/${RP_ID}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${WORLDCOIN_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: action || "verify-account" }),
    });
    
    if (!response.ok) {
      console.error("Failed to get rp-context", await response.text());
      return res.status(500).json({ error: "Failed to fetch rp_context" });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error fetching rp_context" });
  }
});

// Simulate World ID verification
app.post("/api/verify", async (req, res) => {
  const { proof, fullProof } = req.body;
  const worldId = proof || `world_id_${Math.random().toString(36).substr(2, 9)}`;
  
  if (fullProof) {
    try {
      const verifyRes = await fetch(`https://developer.world.org/api/v4/verify/${RP_ID}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${WORLDCOIN_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fullProof),
      });

      if (!verifyRes.ok) {
        const errorData = await verifyRes.json();
        console.error("Worldcoin verification failed:", errorData);
        return res.status(400).json({ error: "Invalid proof provided" });
      }
    } catch (error) {
      console.error("Error verifying proof with Worldcoin API:", error);
      return res.status(500).json({ error: "Internal server error verifying proof" });
    }
  }
  
  if (!users[worldId]) {
    users[worldId] = {
      id: worldId,
      balance_wld: 0,
      tickets: {}
    };
  }
  
  res.json({ success: true, user: users[worldId] });
});

// Get user state
app.get("/api/user/:id", (req, res) => {
  const user = users[req.params.id];
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json(user);
});

// Airdrop some WLD for testing
app.post("/api/airdrop", (req, res) => {
  const { userId } = req.body;
  const user = users[userId];
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  user.balance_wld += 25; // Give 25 WLD
  res.json({ success: true, balance: user.balance_wld });
});

// Get raffles
app.get("/api/raffles", (req, res) => {
  res.json(Object.values(allRaffles));
});

// Buy tickets
app.post("/api/buy-tickets", (req, res) => {
  const { userId, raffleId, amount } = req.body;
  const user = users[userId];
  const raffle = allRaffles[raffleId];
  const ticketAmount = parseInt(amount, 10);

  if (!user) return res.status(404).json({ error: "User not found" });
  if (!raffle) return res.status(404).json({ error: "Raffle not found" });
  if (isNaN(ticketAmount) || ticketAmount <= 0) return res.status(400).json({ error: "Invalid amount" });
  if (raffle.status !== "active") return res.status(400).json({ error: "Raffle is not active" });

  const totalCost = raffle.ticketPriceWld * ticketAmount;
  if (user.balance_wld < totalCost) {
    return res.status(400).json({ error: "Insufficient WLD balance" });
  }

  // Deduct balance and add tickets
  user.balance_wld -= totalCost;
  user.tickets[raffleId] = (user.tickets[raffleId] || 0) + ticketAmount;
  
  // Update raffle stats
  raffle.totalTicketsSold += ticketAmount;

  res.json({ success: true, user, raffle });
});

// --- Vite Middleware for Development / Static serving for Production ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
