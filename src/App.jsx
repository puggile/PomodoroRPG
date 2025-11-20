import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Coffee, Brain, Zap, ShoppingBag, X, Trophy, Coins, Star, Beaker, Sparkles } from 'lucide-react';

// --- Constants & Config ---
const MODES = {
    FOCUS: { id: 'focus', label: 'Focus Quest', time: 25 * 60, color: 'text-red-500', bg: 'bg-red-500', border: 'border-red-500', xp: 100, gold: 10 },
    SHORT_BREAK: { id: 'short', label: 'Short Rest', time: 5 * 60, color: 'text-emerald-500', bg: 'bg-emerald-500', border: 'border-emerald-500', xp: 20, gold: 0 },
    LONG_BREAK: { id: 'long', label: 'Long Rest', time: 15 * 60, color: 'text-blue-500', bg: 'bg-blue-500', border: 'border-blue-500', xp: 20, gold: 0 },
};

const THEMES = {
    DEFAULT: { id: 'default', name: 'Classic RPG', bg: 'bg-slate-900', card: 'bg-slate-800', text: 'text-slate-100', accent: 'text-yellow-400', cost: 0 },
    FOREST: { id: 'forest', name: 'Elven Forest', bg: 'bg-green-900', card: 'bg-green-800', text: 'text-green-50', accent: 'text-amber-300', cost: 50 },
    CYBER: { id: 'cyber', name: 'Cyberpunk City', bg: 'bg-zinc-900', card: 'bg-zinc-800', text: 'text-cyan-50', accent: 'text-pink-500', cost: 100 },
    ROYAL: { id: 'royal', name: 'Royal Palace', bg: 'bg-purple-900', card: 'bg-purple-800', text: 'text-purple-50', accent: 'text-yellow-300', cost: 200 },
    MINIMAL: { id: 'minimal', name: 'Abyssal Void', bg: 'bg-black', card: 'bg-neutral-900', text: 'text-white', accent: 'text-white', cost: 150 },
    OCEAN: { id: 'ocean', name: 'Deep Ocean', bg: 'bg-cyan-950', card: 'bg-cyan-900', text: 'text-cyan-50', accent: 'text-cyan-300', cost: 120 },
};

const CONSUMABLES = {
    XP_POTION: { id: 'xp_potion', name: 'Potion of Wisdom', description: '+50% XP for next quest', cost: 30, icon: <Brain size={20} />, type: 'xp_boost', value: 1.5 },
    GOLD_POTION: { id: 'gold_potion', name: 'Elixir of Midas', description: '+50% Gold for next quest', cost: 30, icon: <Coins size={20} />, type: 'gold_boost', value: 1.5 },
};

// --- Helper Functions ---
const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const calculateLevel = (xp) => {
    return 1 + Math.floor(xp / 500);
};

const getProgressToNextLevel = (xp) => {
    const currentLevelXp = Math.floor(xp / 500) * 500;
    const progress = xp - currentLevelXp;
    return (progress / 500) * 100;
};

// --- Main Component ---
export default function App() {
    // -- State --
    const [mode, setMode] = useState('FOCUS');
    const [timeLeft, setTimeLeft] = useState(MODES.FOCUS.time);
    const [isActive, setIsActive] = useState(false);
    const [stats, setStats] = useState(() => {
        const saved = localStorage.getItem('focusQuestStats');
        const parsed = saved ? JSON.parse(saved) : { xp: 0, gold: 0, level: 1, unlockedThemes: ['default'], inventory: {} };
        // Migration for old saves
        if (!parsed.inventory) parsed.inventory = {};
        return parsed;
    });
    const [currentThemeId, setCurrentThemeId] = useState(() => localStorage.getItem('focusQuestTheme') || 'default');
    const [activeEffects, setActiveEffects] = useState(() => {
        const saved = localStorage.getItem('focusQuestEffects');
        return saved ? JSON.parse(saved) : [];
    });
    const [showShop, setShowShop] = useState(false);
    const [notification, setNotification] = useState(null);

    const timerRef = useRef(null);
    const theme = Object.values(THEMES).find(t => t.id === currentThemeId) || THEMES.DEFAULT;

    // -- Effects --
    useEffect(() => {
        localStorage.setItem('focusQuestStats', JSON.stringify(stats));
    }, [stats]);

    useEffect(() => {
        localStorage.setItem('focusQuestTheme', currentThemeId);
    }, [currentThemeId]);

    useEffect(() => {
        localStorage.setItem('focusQuestEffects', JSON.stringify(activeEffects));
    }, [activeEffects]);

    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && isActive) {
            handleComplete();
        }
        return () => clearInterval(timerRef.current);
    }, [isActive, timeLeft]);

    // -- Handlers --
    const handleStartPause = () => {
        if (timeLeft === 0) {
            setTimeLeft(MODES[mode].time);
            setIsActive(true);
        } else {
            setIsActive(!isActive);
        }
    };

    const handleReset = () => {
        setIsActive(false);
        setTimeLeft(MODES[mode].time);
        // Penalty logic
        if (mode === 'FOCUS' && timeLeft < MODES.FOCUS.time && timeLeft > 0) {
            setStats(prev => ({ ...prev, xp: Math.max(0, prev.xp - 50) }));
            showNotification("Quest Abandoned! -50 XP", "error");
        }
    };

    const handleModeChange = (newMode) => {
        if (isActive) {
            const confirmSwitch = window.confirm("Switching quests will abandon current progress. Continue?");
            if (!confirmSwitch) return;
            handleReset(); // Will trigger penalty if in focus mode
        }
        setMode(newMode);
        setIsActive(false);
        setTimeLeft(MODES[newMode].time);
    };

    const handleComplete = () => {
        setIsActive(false);
        clearInterval(timerRef.current);

        let rewardXp = MODES[mode].xp;
        let rewardGold = MODES[mode].gold;

        // Apply Active Effects
        const newActiveEffects = [];
        activeEffects.forEach(effect => {
            if (effect.type === 'xp_boost') {
                rewardXp = Math.floor(rewardXp * effect.value);
                showNotification(`XP Boost Applied!`, "info");
            } else if (effect.type === 'gold_boost') {
                rewardGold = Math.floor(rewardGold * effect.value);
                showNotification(`Gold Boost Applied!`, "info");
            }
            // Consumables are one-time use per quest? Or duration based? 
            // Let's make them one-time use for simplicity of "next quest".
        });
        setActiveEffects([]); // Clear effects after use

        setStats(prev => ({
            ...prev,
            xp: prev.xp + rewardXp,
            gold: prev.gold + rewardGold,
            level: calculateLevel(prev.xp + rewardXp)
        }));

        playNotificationSound();
        showNotification(`Quest Complete! +${rewardXp} XP ${rewardGold > 0 ? `+${rewardGold} Gold` : ''}`, "success");
    };

    const buyTheme = (themeKey) => {
        const themeToBuy = THEMES[themeKey];
        if (stats.unlockedThemes.includes(themeToBuy.id)) {
            setCurrentThemeId(themeToBuy.id);
            showNotification(`Equipped ${themeToBuy.name}`, "info");
        } else if (stats.gold >= themeToBuy.cost) {
            setStats(prev => ({
                ...prev,
                gold: prev.gold - themeToBuy.cost,
                unlockedThemes: [...prev.unlockedThemes, themeToBuy.id]
            }));
            setCurrentThemeId(themeToBuy.id);
            showNotification(`Purchased ${themeToBuy.name}!`, "success");
        } else {
            showNotification("Not enough Gold!", "error");
        }
    };

    const buyConsumable = (itemKey) => {
        const item = CONSUMABLES[itemKey];
        if (stats.gold >= item.cost) {
            setStats(prev => {
                const newInventory = { ...prev.inventory };
                newInventory[item.id] = (newInventory[item.id] || 0) + 1;
                return {
                    ...prev,
                    gold: prev.gold - item.cost,
                    inventory: newInventory
                };
            });
            showNotification(`Bought ${item.name}`, "success");
        } else {
            showNotification("Not enough Gold!", "error");
        }
    };

    const useConsumable = (itemKey) => {
        const item = CONSUMABLES[itemKey];
        if (stats.inventory[item.id] > 0) {
            // Check if effect already active
            if (activeEffects.some(e => e.id === item.id)) {
                showNotification("Effect already active!", "error");
                return;
            }

            setStats(prev => {
                const newInventory = { ...prev.inventory };
                newInventory[item.id] -= 1;
                return { ...prev, inventory: newInventory };
            });
            setActiveEffects(prev => [...prev, item]);
            showNotification(`Used ${item.name}`, "info");
        }
    };

    const showNotification = (msg, type) => {
        setNotification({ msg, type });
        setTimeout(() => setNotification(null), 3000);
    };

    const playNotificationSound = () => {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(500, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);

            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.5);
        } catch (e) {
            console.error("Audio play failed", e);
        }
    };

    // -- Render Helpers --
    const currentModeConfig = MODES[mode];
    const progress = ((currentModeConfig.time - timeLeft) / currentModeConfig.time) * 100;

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-500 font-sans flex flex-col items-center justify-center p-4 relative overflow-hidden`}>

            {/* Notification Toast */}
            {notification && (
                <div className={`absolute top-4 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-lg shadow-xl z-50 animate-bounce
          ${notification.type === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-500 text-black font-bold'}`}>
                    {notification.msg}
                </div>
            )}

            {/* Header / Stats Bar */}
            <div className={`w-full max-w-md ${theme.card} p-4 rounded-2xl shadow-2xl mb-8 border border-opacity-20 border-white`}>
                <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                        <div className={`w-10 h-10 rounded-full ${theme.bg} flex items-center justify-center text-2xl border-2 ${theme.accent.replace('text-', 'border-')}`}>
                            {stats.level >= 10 ? '👑' : stats.level >= 5 ? '⚔️' : '🛡️'}
                        </div>
                        <div>
                            <h2 className="font-bold text-lg leading-none">Hero Lvl {stats.level}</h2>
                            <span className="text-xs opacity-70">Novice Adventurer</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 text-yellow-400 font-bold">
                            <Coins size={16} />
                            <span>{stats.gold}</span>
                        </div>
                        <button onClick={() => setShowShop(true)} className="p-2 hover:bg-white/10 rounded-full transition-colors relative">
                            <ShoppingBag size={20} />
                            {/* Shop notification dot if can afford? Maybe later */}
                        </button>
                    </div>
                </div>

                {/* XP Bar */}
                <div className="relative w-full h-4 bg-black/40 rounded-full overflow-hidden mb-2">
                    <div
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
                        style={{ width: `${getProgressToNextLevel(stats.xp)}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tracking-wider text-white shadow-black drop-shadow-md">
                        {stats.xp} XP
                    </div>
                </div>

                {/* Active Effects Bar */}
                {activeEffects.length > 0 && (
                    <div className="flex gap-2 mt-2">
                        {activeEffects.map((effect, idx) => (
                            <div key={idx} className="flex items-center gap-1 text-xs bg-white/10 px-2 py-1 rounded-full text-yellow-300 animate-pulse">
                                <Sparkles size={10} />
                                {effect.name} Active
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Main Timer Card */}
            <div className={`w-full max-w-md ${theme.card} p-8 rounded-3xl shadow-2xl border-2 ${currentModeConfig.border} relative`}>
                {/* Mode Tabs */}
                <div className="flex justify-center gap-2 mb-8">
                    {Object.values(MODES).map((m) => (
                        <button
                            key={m.id}
                            onClick={() => handleModeChange(m.id === 'focus' ? 'FOCUS' : m.id === 'short' ? 'SHORT_BREAK' : 'LONG_BREAK')}
                            className={`px-4 py-2 rounded-full text-sm font-bold transition-all duration-300
                ${mode === (m.id === 'focus' ? 'FOCUS' : m.id === 'short' ? 'SHORT_BREAK' : 'LONG_BREAK')
                                    ? `${m.bg} text-white shadow-lg scale-105`
                                    : 'bg-black/20 hover:bg-black/40 opacity-70'}`}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>

                {/* Timer Display */}
                <div className="relative flex items-center justify-center mb-10">
                    {/* Circular Progress Background */}
                    <svg className="w-64 h-64 transform -rotate-90">
                        <circle
                            cx="128" cy="128" r="120"
                            stroke="currentColor" strokeWidth="8"
                            fill="transparent"
                            className="text-black/20"
                        />
                        <circle
                            cx="128" cy="128" r="120"
                            stroke="currentColor" strokeWidth="8"
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 120}
                            strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                            className={`${currentModeConfig.color} transition-all duration-1000 ease-linear`}
                            strokeLinecap="round"
                        />
                    </svg>

                    {/* Time Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-6xl font-black tracking-tighter ${isActive ? 'animate-pulse' : ''}`}>
                            {formatTime(timeLeft)}
                        </span>
                        <span className="text-sm uppercase tracking-widest opacity-60 mt-2 font-bold">
                            {isActive ? 'Quest in Progress' : 'Ready to Start'}
                        </span>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex justify-center gap-6">
                    <button
                        onClick={handleStartPause}
                        className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-all hover:scale-110 active:scale-95
              ${isActive ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                    >
                        {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                    </button>

                    <button
                        onClick={handleReset}
                        className="w-16 h-16 rounded-full bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
                    >
                        <RotateCcw size={28} />
                    </button>
                </div>
            </div>

            {/* Shop Modal */}
            {showShop && (
                <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className={`w-full max-w-md ${theme.card} rounded-2xl shadow-2xl overflow-hidden border border-white/10 flex flex-col max-h-[85vh]`}>
                        <div className="p-4 border-b border-white/10 flex justify-between items-center shrink-0">
                            <h3 className="text-xl font-bold flex items-center gap-2">
                                <ShoppingBag className="text-yellow-400" /> Item Shop
                            </h3>
                            <button onClick={() => setShowShop(false)} className="p-1 hover:bg-white/10 rounded-full">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto flex-grow">
                            {/* Consumables Section */}
                            <h4 className="text-sm font-bold uppercase tracking-wider opacity-70 mb-3">Consumables</h4>
                            <div className="grid grid-cols-1 gap-3 mb-6">
                                {Object.entries(CONSUMABLES).map(([key, item]) => {
                                    const ownedCount = stats.inventory[item.id] || 0;
                                    return (
                                        <div key={key} className="p-3 rounded-xl bg-black/20 border border-white/10 flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-lg bg-indigo-900/50 flex items-center justify-center text-indigo-300">
                                                    {item.icon}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-sm">{item.name}</h4>
                                                    <p className="text-xs opacity-60">{item.description}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-xs text-yellow-400 flex items-center gap-1"><Coins size={10} /> {item.cost}</span>
                                                        {ownedCount > 0 && <span className="text-xs text-green-400 font-bold">Owned: {ownedCount}</span>}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <button
                                                    onClick={() => buyConsumable(key)}
                                                    className={`px-3 py-1 rounded text-xs font-bold transition-all
                                                        ${stats.gold >= item.cost ? 'bg-yellow-500 hover:bg-yellow-600 text-black' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}
                                                >
                                                    Buy
                                                </button>
                                                {ownedCount > 0 && (
                                                    <button
                                                        onClick={() => useConsumable(key)}
                                                        className="px-3 py-1 rounded text-xs font-bold bg-green-600 hover:bg-green-700 text-white"
                                                    >
                                                        Use
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Themes Section */}
                            <h4 className="text-sm font-bold uppercase tracking-wider opacity-70 mb-3">Themes</h4>
                            <div className="grid grid-cols-1 gap-3">
                                {Object.entries(THEMES).map(([key, t]) => {
                                    const isUnlocked = stats.unlockedThemes.includes(t.id);
                                    const isEquipped = currentThemeId === t.id;

                                    return (
                                        <div key={key} className={`p-3 rounded-xl border-2 flex justify-between items-center transition-all
                      ${isEquipped ? 'border-yellow-400 bg-yellow-400/10' : 'border-white/10 hover:border-white/30 bg-black/20'}`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-lg ${t.bg} border border-white/20 shadow-inner`}></div>
                                                <div>
                                                    <h4 className="font-bold text-sm">{t.name}</h4>
                                                    {!isUnlocked && <span className="text-xs text-yellow-400 flex items-center gap-1"><Coins size={10} /> {t.cost} Gold</span>}
                                                    {isUnlocked && <span className="text-xs text-green-400">Owned</span>}
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => buyTheme(key)}
                                                disabled={isEquipped}
                                                className={`px-3 py-1 rounded text-xs font-bold transition-all
                          ${isEquipped
                                                        ? 'bg-transparent text-yellow-400 cursor-default'
                                                        : isUnlocked
                                                            ? 'bg-white/10 hover:bg-white/20 text-white'
                                                            : stats.gold >= t.cost
                                                                ? 'bg-yellow-500 hover:bg-yellow-600 text-black'
                                                                : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}
                                            >
                                                {isEquipped ? 'Equipped' : isUnlocked ? 'Equip' : 'Buy'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-4 bg-black/20 text-center text-xs opacity-50 shrink-0">
                            Complete quests to earn Gold and unlock new items!
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
