import React, { useState, useEffect, useRef } from 'react';
import {
    Code,
    Briefcase,
    BookOpen,
    Bus,
    Sun,
    CheckCircle2,
    Clock,
    Utensils,
    Sparkles,
    Volume2,
    Loader2,
    XCircle
} from 'lucide-react';

const RoutineApp = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    // AI State
    const [aiLoading, setAiLoading] = useState(false);
    const [aiResponse, setAiResponse] = useState(null);
    const [activeTaskId, setActiveTaskId] = useState(null);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const audioRef = useRef(null);

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ""; // API Key injected at runtime or from environment

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);

    const getIcon = (type) => {
        switch (type) {
            case 'code': return <Code size={20} className="text-blue-600" />;
            case 'commute': return <Bus size={20} className="text-orange-500" />;
            case 'prep': return <CheckCircle2 size={20} className="text-teal-500" />;
            case 'food': return <Utensils size={20} className="text-red-500" />;
            case 'work': return <Briefcase size={20} className="text-slate-600" />;
            case 'study': return <BookOpen size={20} className="text-purple-600" />;
            default: return <Clock size={20} className="text-gray-500" />;
        }
    };

    const getCardColor = (type) => {
        switch (type) {
            case 'code': return 'border-l-4 border-blue-500 bg-blue-50/50';
            case 'commute': return 'border-l-4 border-orange-400 bg-orange-50/50';
            case 'food': return 'border-l-4 border-red-400 bg-red-50/50';
            case 'work': return 'border-l-4 border-slate-500 bg-slate-50/50';
            case 'study': return 'border-l-4 border-purple-500 bg-purple-50/50';
            default: return 'border-l-4 border-gray-300 bg-gray-50/50';
        }
    };

    const parseTime = (timeStr) => {
        const [time, period] = timeStr.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;
        return hours * 60 + minutes;
    };

    const routineData = [
        { id: 1, start: "5:00 AM", end: "7:00 AM", title: "Coding (Deep Work Session 1)", type: "code", details: ["Fresh mind", "No distractions", "Best time for skill growth"] },
        { id: 2, start: "7:00 AM", end: "7:30 AM", title: "Get Ready & Leave for Office", type: "commute", details: [] },
        { id: 3, start: "7:30 AM", end: "8:00 AM", title: "Sanitization / Prepare for Work", type: "prep", details: [] },
        { id: 4, start: "8:00 AM", end: "9:30 AM", title: "Coding (Deep Work Session 2)", type: "code", details: ["Builds consistency", "Doubles coding progress"] },
        { id: 5, start: "9:30 AM", end: "10:00 AM", title: "Breakfast + Small Break", type: "food", details: ["Eat properly", "Relax your brain"] },
        { id: 6, start: "10:00 AM", end: "1:00 PM", title: "Office Work (Focus Block 1)", type: "work", details: [] },
        { id: 7, start: "1:00 PM", end: "4:00 PM", title: "Study for Exam", type: "study", details: ["Mind active after office", "Take 5-min breaks hourly"] },
        { id: 8, start: "4:00 PM", end: "4:30 PM", title: "Office Work (Wrap-up)", type: "work", details: [] },
        { id: 9, start: "4:30 PM", end: "6:00 PM", title: "Coding (Deep Work Session 3)", type: "code", details: ["3rd session of the day", "Perfect for daily goals"] },
        { id: 10, start: "6:00 PM", end: "6:30 PM", title: "Travel Home", type: "commute", details: [] },
        { id: 11, start: "6:30 PM", end: "8:00 PM", title: "Coding / Project Work", type: "code", details: ["Personal apps & Charibazar", "Ecommerce projects", "Learn Flutter / WP / APIs"] },
        { id: 12, start: "8:00 PM", end: "8:30 PM", title: "Dinner + Break", type: "food", details: [] },
        { id: 13, start: "8:30 PM", end: "10:00 PM", title: "Tuition + Study", type: "study", details: ["Revise BBS 3rd year topics", "Prepare for exams"] },
    ];

    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

    const isActive = (start, end) => {
        const startMins = parseTime(start);
        const endMins = parseTime(end);
        return currentMinutes >= startMins && currentMinutes < endMins;
    };

    const isPast = (end) => {
        const endMins = parseTime(end);
        return currentMinutes >= endMins;
    };

    // --- Gemini API Integration ---

    const handleGetAdvice = async (task) => {
        setAiLoading(true);
        setAiResponse(null);
        setActiveTaskId(task.id);
        setIsPlayingAudio(false);

        try {
            const prompt = `
        You are an elite productivity coach tailored for a hardworking developer in Nepal. 
        The user is currently doing: "${task.title}". 
        Context details: ${task.details.join(', ')}.
        
        If this is a Coding session: Give a specific 1-sentence technical challenge or mindset tip (e.g., "Refactor one function to be pure").
        If this is Studying: Give a 1-sentence memory retention tip or a quick quiz question related to BBS/Finance if implied.
        If this is Commute/Break: Give a 1-sentence wellness or mindfulness tip.
        
        Keep it under 30 words. Be encouraging but strict.
      `;

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }]
                    })
                }
            );

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "Keep pushing! You're doing great.";
            setAiResponse(text);

        } catch (error) {
            console.error("AI Error:", error);
            setAiResponse("Stay focused! You got this.");
        } finally {
            setAiLoading(false);
        }
    };

    const handleSpeakAdvice = async () => {
        if (!aiResponse) return;
        setIsPlayingAudio(true);

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: `Please speak this text: ${aiResponse}` }] }],
                        generationConfig: {
                            responseModalities: ["AUDIO"],
                            speechConfig: {
                                voiceConfig: {
                                    prebuiltVoiceConfig: { voiceName: "Kore" }
                                }
                            }
                        }
                    })
                }
            );

            const data = await response.json();
            const audioContent = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

            if (audioContent) {
                // Convert base64 to blob and play
                const byteCharacters = atob(audioContent);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                playPCM(byteArray.buffer);
            }

        } catch (error) {
            console.error("TTS Error:", error);
            setIsPlayingAudio(false);
        }
    };

    // Helper to play raw PCM (assuming 24kHz 1 channel linear16 for Gemini TTS default)
    const playPCM = (arrayBuffer) => {
        // Note: If reusing AudioContext, ensure state is managed. For this demo, new instance fine.
        // However, Chrome blocks audio without interaction. This is called from click handler, so it's fine.

        // We will use the WAV method as it's more compatible than raw decode sometimes.
        const wavBytes = addWavHeader(arrayBuffer, 24000, 1);
        const blob = new Blob([wavBytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setIsPlayingAudio(false);
        audio.play().catch(e => {
            console.error("Playback error", e);
            setIsPlayingAudio(false);
        });
    };

    const addWavHeader = (pcmData, sampleRate, numChannels) => {
        const header = new ArrayBuffer(44);
        const view = new DataView(header);
        const dataLen = pcmData.byteLength;

        // RIFF identifier
        writeString(view, 0, 'RIFF');
        // file length
        view.setUint32(4, 36 + dataLen, true);
        // RIFF type
        writeString(view, 8, 'WAVE');
        // format chunk identifier
        writeString(view, 12, 'fmt ');
        // format chunk length
        view.setUint32(16, 16, true);
        // sample format (raw)
        view.setUint16(20, 1, true);
        // channel count
        view.setUint16(22, numChannels, true);
        // sample rate
        view.setUint32(24, sampleRate, true);
        // byte rate (sample rate * block align)
        view.setUint32(28, sampleRate * 2 * numChannels, true);
        // block align (channel count * bytes per sample)
        view.setUint16(32, numChannels * 2, true);
        // bits per sample
        view.setUint16(34, 16, true);
        // data chunk identifier
        writeString(view, 36, 'data');
        // data chunk length
        view.setUint32(40, dataLen, true);

        const wavFile = new Uint8Array(header.byteLength + dataLen);
        wavFile.set(new Uint8Array(header), 0);
        wavFile.set(new Uint8Array(pcmData), header.byteLength);

        return wavFile;
    };

    const writeString = (view, offset, string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };


    return (
        <div className="min-h-screen bg-gray-50 font-sans text-slate-800 pb-12">
            {/* Header Section */}
            <header className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white pt-10 pb-20 px-4 shadow-lg rounded-b-[2.5rem]">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="flex justify-center mb-4">
                        <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm">
                            <Sun className="text-yellow-300 w-8 h-8 animate-pulse" />
                        </div>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-bold mb-3 tracking-tight">
                        Optimized Daily Routine
                    </h1>
                    <p className="text-blue-100 text-lg md:text-xl font-medium opacity-90">
                        Productivity • Learning • Health
                    </p>
                    <p className="text-sm mt-2 text-blue-200">
                        Powered by Gemini AI ✨
                    </p>
                </div>
            </header>

            {/* Main Timeline Container */}
            <main className="max-w-2xl mx-auto px-4 -mt-12 relative z-10">

                {/* Live Status Card */}
                <div className="bg-white rounded-xl shadow-xl p-6 mb-8 border border-gray-100 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Current Time</p>
                        <p className="text-2xl font-bold text-slate-800">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status</p>
                        <div className="flex items-center gap-2 justify-end mt-1">
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                            </span>
                            <span className="text-sm font-semibold text-green-600">Active</span>
                        </div>
                    </div>
                </div>

                {/* Timeline List */}
                <div className="space-y-4">
                    {routineData.map((item) => {
                        const active = isActive(item.start, item.end);
                        const past = isPast(item.end);
                        const isAiActive = activeTaskId === item.id;

                        return (
                            <div
                                key={item.id}
                                className={`
                  relative bg-white rounded-lg shadow-sm p-4 transition-all duration-300
                  ${active ? 'ring-2 ring-blue-500 shadow-blue-200 scale-102 z-20' : 'hover:shadow-md'}
                  ${past ? 'opacity-70 grayscale-[0.5]' : ''}
                  ${getCardColor(item.type)}
                `}
                            >
                                <div className="flex items-start gap-4">
                                    {/* Time Column */}
                                    <div className="flex-shrink-0 w-20 pt-1 text-center">
                                        <span className={`block text-sm font-bold ${active ? 'text-blue-700' : 'text-slate-600'}`}>
                                            {item.start}
                                        </span>
                                        <span className="text-xs text-gray-400 block mb-1">to</span>
                                        <span className="text-xs font-medium text-gray-500">
                                            {item.end}
                                        </span>
                                    </div>

                                    {/* Icon & Content */}
                                    <div className="flex-grow pb-1 border-l border-gray-100 pl-4">
                                        <div className="flex items-center gap-2 mb-1">
                                            {getIcon(item.type)}
                                            <h3 className={`font-bold text-lg leading-tight ${active ? 'text-blue-800' : 'text-slate-800'}`}>
                                                {item.title}
                                            </h3>
                                        </div>

                                        {item.details.length > 0 && (
                                            <ul className="mt-2 space-y-1">
                                                {item.details.map((detail, idx) => (
                                                    <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                                                        <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0"></span>
                                                        {detail}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {/* AI Coach Area - Only visible for current active item */}
                                        {active && (
                                            <div className="mt-4 pt-3 border-t border-blue-100">
                                                {!aiResponse && !aiLoading && (
                                                    <button
                                                        onClick={() => handleGetAdvice(item)}
                                                        className="flex items-center gap-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg transition-colors w-full sm:w-auto"
                                                    >
                                                        <Sparkles size={16} className="text-yellow-500" />
                                                        Ask AI Coach for Tips
                                                    </button>
                                                )}

                                                {aiLoading && isAiActive && (
                                                    <div className="flex items-center gap-2 text-sm text-blue-600 animate-pulse">
                                                        <Loader2 size={16} className="animate-spin" />
                                                        Generating productivity hack...
                                                    </div>
                                                )}

                                                {aiResponse && isAiActive && (
                                                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-lg p-3 border border-indigo-100 relative group">
                                                        <div className="flex items-start gap-2">
                                                            <Sparkles size={16} className="text-indigo-500 mt-1 flex-shrink-0" />
                                                            <p className="text-sm text-indigo-900 font-medium leading-relaxed">
                                                                {aiResponse}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-3 justify-end border-t border-indigo-100/50 pt-2">
                                                            <button
                                                                onClick={handleSpeakAdvice}
                                                                disabled={isPlayingAudio}
                                                                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors disabled:opacity-50"
                                                            >
                                                                {isPlayingAudio ? (
                                                                    <Loader2 size={14} className="animate-spin" />
                                                                ) : (
                                                                    <Volume2 size={14} />
                                                                )}
                                                                {isPlayingAudio ? "Speaking..." : "Read Aloud"}
                                                            </button>
                                                            <button
                                                                onClick={() => setAiResponse(null)}
                                                                className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors"
                                                            >
                                                                <XCircle size={14} />
                                                                Close
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Status Indicator */}
                                    {active && (
                                        <div className="absolute top-4 right-4 hidden sm:block">
                                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                                                Now
                                            </span>
                                        </div>
                                    )}
                                    {past && (
                                        <div className="absolute top-4 right-4 hidden sm:block">
                                            <CheckCircle2 className="w-5 h-5 text-gray-300" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Motivational Footer */}
                <div className="mt-10 text-center py-6 bg-white rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-lg font-bold text-slate-800 mb-2">Consistency is Key 🔑</h4>
                    <p className="text-slate-600 px-4 max-w-md mx-auto text-sm">
                        Sticking to this routine helps balance your job, studies, and personal coding projects.
                        Keep pushing towards your goals!
                    </p>
                </div>
            </main>
        </div>
    );
};

export default RoutineApp;
