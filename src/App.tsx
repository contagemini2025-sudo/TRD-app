import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Ticket, Wallet, LogIn, CheckCircle2, ChevronRight, Gift, Fingerprint, RefreshCcw, Trophy } from 'lucide-react';
import { IDKitRequestWidget, proofOfHuman } from '@worldcoin/idkit';

// --- Types ---
type User = {
  id: string;
  balance_wld: number;
  tickets: Record<string, number>;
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

// --- API Helpers ---
const API = {
  verify: async (proofData?: any): Promise<User> => {
    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        proof: proofData?.nullifier_hash || `world_id_demo_${Math.floor(Math.random() * 10000)}`,
        fullProof: proofData 
      })
    });
    const data = await res.json();
    return data.user;
  },
  getUser: async (id: string): Promise<User> => {
    const res = await fetch(`/api/user/${id}`);
    return await res.json();
  },
  getRaffles: async (): Promise<Raffle[]> => {
    const res = await fetch('/api/raffles');
    return await res.json();
  },
  buyTickets: async (userId: string, raffleId: string, amount: number): Promise<{ user: User, raffle: Raffle }> => {
    const res = await fetch('/api/buy-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, raffleId, amount })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to buy tickets');
    }
    return await res.json();
  },
  airdrop: async (userId: string): Promise<number> => {
    const res = await fetch('/api/airdrop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    const data = await res.json();
    return data.balance;
  }
};

// --- Components ---

function RaffleCard({ 
  raffle, 
  userTickets, 
  onBuy 
}: { 
  raffle: Raffle, 
  userTickets: number, 
  onBuy: (amount: number) => void 
}) {
  const [amount, setAmount] = useState(1);
  const [buying, setBuying] = useState(false);

  const handleBuy = async () => {
    setBuying(true);
    await onBuy(amount);
    setBuying(false);
    setAmount(1);
  };

  const daysLeft = Math.ceil((new Date(raffle.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-zinc-900 border rounded-2xl overflow-hidden transition-colors ${raffle.status === 'active' ? 'border-zinc-800 hover:border-zinc-700' : 'border-zinc-800/50 opacity-80'}`}
    >
      <div className="h-48 overflow-hidden relative">
        <img src={raffle.imageUrl} alt={raffle.title} className={`w-full h-full object-cover ${raffle.status === 'ended' && 'grayscale'}`} />
        {raffle.status === 'active' ? (
          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-emerald-400 border border-emerald-500/20">
            {daysLeft} days left
          </div>
        ) : (
          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-zinc-400 border border-zinc-500/20">
            Completed
          </div>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-white mb-2 font-display">{raffle.title}</h3>
        <p className="text-zinc-400 text-sm mb-6 h-10">{raffle.description}</p>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/50">
            <div className="text-xs text-zinc-500 mb-1">Prize Value</div>
            <div className="font-mono text-zinc-200">{raffle.prizeValue}</div>
          </div>
          <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/50">
            <div className="text-xs text-zinc-500 mb-1">Ticket Price</div>
            <div className="font-mono text-emerald-400 font-bold">{raffle.ticketPriceWld} WLD</div>
          </div>
        </div>

        {raffle.status === 'active' ? (
          <div className="flex items-end justify-between gap-4">
            <div className="flex-1">
              <label className="block text-xs text-zinc-500 mb-2">Buy Tickets</label>
              <div className="flex bg-zinc-950 rounded-xl border border-zinc-800 p-1">
                <button 
                  onClick={() => setAmount(Math.max(1, amount - 1))}
                  className="px-3 py-1 text-zinc-400 hover:text-white transition-colors"
                >-</button>
                <input 
                  type="number" 
                  value={amount}
                  onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-transparent text-center font-mono text-white outline-none"
                />
                <button 
                  onClick={() => setAmount(amount + 1)}
                  className="px-3 py-1 text-zinc-400 hover:text-white transition-colors"
                >+</button>
              </div>
            </div>
            <button 
              onClick={handleBuy}
              disabled={buying}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50 h-11"
            >
              {buying ? <RefreshCcw className="w-4 h-4 animate-spin" /> : 'Purchase'}
            </button>
          </div>
        ) : (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center flex-shrink-0">
              <Trophy className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-1">Winner</div>
              <div className="font-mono text-yellow-500 text-sm">{raffle.winner || 'Pending Draw...'}</div>
            </div>
          </div>
        )}

        {userTickets > 0 && (
          <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between text-sm">
            <span className="text-zinc-500">Your Tickets:</span>
            <span className="font-mono text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-lg border border-emerald-400/20">
              {userTickets} <Ticket className="w-3 h-3 inline ml-1 mb-0.5" />
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isIDKitOpen, setIsIDKitOpen] = useState(false);
  const [rpContext, setRpContext] = useState<any>(null);

  useEffect(() => {
    if (user) {
      API.getRaffles().then(setRaffles);
    }
  }, [user]);

  const handleOpenIDKit = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rp-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-account" })
      });
      const data = await res.json();
      setRpContext(data);
      setIsIDKitOpen(true);
    } catch (err) {
      setError("Failed to fetch rpContext. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyProofOnBackend = async (proof: any) => {
    // Here we would normally send the proof to our backend to verify against the Worldcoin Developer Portal
    // For this demo, we'll simulate the backend verification
    const loggedInUser = await API.verify(proof);
    setUser(loggedInUser);
  };

  const handleBuy = async (raffleId: string, amount: number) => {
    if (!user) return;
    setError(null);
    try {
      const res = await API.buyTickets(user.id, raffleId, amount);
      setUser(res.user);
      setRaffles(raffles.map(r => r.id === raffleId ? res.raffle : r));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAirdrop = async () => {
    if (!user) return;
    const newBalance = await API.airdrop(user.id);
    setUser({ ...user, balance_wld: newBalance });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 font-sans">
        {rpContext && (
          <IDKitRequestWidget
            app_id="app_8e458f6efb5bcdcea65d4a80e77be3bd"
            action="verify-account"
            rp_context={rpContext}
            open={isIDKitOpen}
            onOpenChange={setIsIDKitOpen}
            preset={proofOfHuman()}
            onSuccess={verifyProofOnBackend}
          />
        )}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 p-8 rounded-3xl text-center shadow-2xl shadow-emerald-900/20"
        >
          <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner shadow-black">
            <Gift className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-3 font-display">World Raffle</h1>
          <p className="text-zinc-400 mb-10 leading-relaxed">
            Exchange your Worldcoin (WLD) for tickets to win exclusive prizes. Verified humans only.
          </p>

          <button 
            onClick={handleOpenIDKit}
            disabled={loading}
            className="w-full bg-white hover:bg-zinc-200 text-black font-semibold py-4 rounded-xl flex items-center justify-center gap-3 transition-colors disabled:opacity-70 group"
          >
            {loading ? (
              <RefreshCcw className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Fingerprint className="w-5 h-5 text-zinc-600 group-hover:text-black transition-colors" />
                Sign in with World ID
              </>
            )}
          </button>
          <p className="text-xs text-zinc-600 mt-6 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Proof of Humanity Required
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Gift className="w-6 h-6 text-emerald-400" />
            <span className="font-bold tracking-tight text-lg font-display">World Raffle</span>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={handleAirdrop}
              className="text-xs text-zinc-400 hover:text-emerald-400 border border-zinc-800 hover:border-emerald-400/30 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2"
            >
              <RefreshCcw className="w-3 h-3" /> Testnet Faucet
            </button>
            <div className="bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl flex items-center gap-3">
              <Wallet className="w-4 h-4 text-zinc-500" />
              <span className="font-mono font-medium">{user.balance_wld} <span className="text-emerald-400">WLD</span></span>
            </div>
            <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-700 shadow-inner overflow-hidden">
              <Fingerprint className="w-5 h-5 text-zinc-500" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-4 font-display">Active Raffles</h2>
          <p className="text-zinc-400 max-w-xl">
            Use your WLD balance to purchase tickets for ongoing raffles. Winners are drawn securely on-chain after the countdown ends.
          </p>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-8 flex items-center gap-3"
            >
              <div className="w-2 h-2 rounded-full bg-red-500" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {raffles.filter(r => r.status === 'active').map(raffle => (
            <RaffleCard 
              key={raffle.id}
              raffle={raffle}
              userTickets={user.tickets[raffle.id] || 0}
              onBuy={(amount) => handleBuy(raffle.id, amount)}
            />
          ))}
        </div>

        <div className="mt-20 mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-4 font-display">Past Winners</h2>
          <p className="text-zinc-400 max-w-xl">
            A transparent history of all completed raffles and their verifiable on-chain winners.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 opacity-90">
          {raffles.filter(r => r.status === 'ended').map(raffle => (
            <RaffleCard 
              key={raffle.id}
              raffle={raffle}
              userTickets={user.tickets[raffle.id] || 0}
              onBuy={(amount) => handleBuy(raffle.id, amount)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

