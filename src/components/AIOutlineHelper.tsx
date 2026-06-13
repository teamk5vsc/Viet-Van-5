import React, { useState, useEffect } from 'react';
import { EssayType, GradeResult, GrowthComparison, OutlineSubmission } from '../types';
import { SYLLABUS_DATA } from '../data/syllabus';
import { 
  Sparkles, Pencil, ArrowRight, CheckCircle2, ChevronRight, Play, RefreshCw, 
  Trash2, Award, ClipboardCheck, ArrowUpRight, Check, Save, Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AIChatScaffold from './AIChatScaffold';
import SentenceTransformer from './SentenceTransformer';

interface AIOutlineHelperProps {
  initialGenreId: string;
  initialTopic: string;
  onOutlineSaved: (submission: OutlineSubmission) => void;
  apiKey?: string;
  selectedModel?: string;
}

export default function AIOutlineHelper({ 
  initialGenreId, 
  initialTopic,
  onOutlineSaved,
  apiKey,
  selectedModel 
}: AIOutlineHelperProps) {
  // Navigation
  const [activeSubTab, setActiveSubTab] = useState<'create' | 'track' | 'chat'>('create');
  
  // Core state inputs
  const [selectedGenreId, setSelectedGenreId] = useState<EssayType>((initialGenreId as EssayType) || 'ta-canh');
  const [customTopic, setCustomTopic] = useState(initialTopic || '');
  
  // Tab 1: AI Suggested Outline States
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{
    genre: string;
    requirements: string[];
    outline: { mobi: string[]; thanbi: string[]; ketbi: string[] };
    keywords: string[];
    errorsToAvoid: string[];
  } | null>(null);

  // Tab 2: Growth Tracker States
  const [v1Outline, setV1Outline] = useState('');
  const [isGradingV1, setIsGradingV1] = useState(false);
  const [v1Grade, setV1Grade] = useState<GradeResult | null>(null);
  
  const [v2Outline, setV2Outline] = useState('');
  const [isGradingV2, setIsGradingV2] = useState(false);
  const [comparison, setComparison] = useState<GrowthComparison | null>(null);
  
  // Reflection response state
  const [q1Changes, setQ1Changes] = useState('');
  const [q2Reasons, setQ2Reasons] = useState('');
  const [q3Learnings, setQ3Learnings] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Sync initial genre and topics from parent selection
  useEffect(() => {
    if (initialGenreId) {
      setSelectedGenreId(initialGenreId as EssayType);
    }
    if (initialTopic) {
      setCustomTopic(initialTopic);
    }
  }, [initialGenreId, initialTopic]);

  const activeGenre = SYLLABUS_DATA.find(g => g.id === selectedGenreId) || SYLLABUS_DATA[0];

  // Call /api/gemini/generate to create an outline blueprint
  const handleGenerateAI = async () => {
    if (!customTopic.trim()) return;
    setIsGenerating(true);
    try {
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(apiKey ? { 'x-api-key': apiKey } : {}) },
        body: JSON.stringify({ topic: customTopic, type: selectedGenreId, model: selectedModel })
      });
      const data = await res.json();
      setGeneratedResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Call /api/gemini/grade to evaluate Version 1
  const handleGradeV1 = async () => {
    if (!customTopic.trim() || !v1Outline.trim()) return;
    setIsGradingV1(true);
    try {
      const res = await fetch('/api/gemini/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(apiKey ? { 'x-api-key': apiKey } : {}) },
        body: JSON.stringify({ topic: customTopic, type: selectedGenreId, outline: v1Outline, model: selectedModel })
      });
      const data = await res.json();
      setV1Grade(data);
      // Pre-populate v2 with v1 draft for easy editing
      setV2Outline(v1Outline);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGradingV1(false);
    }
  };

  // Call /api/gemini/compare to evaluate Version 2 against Version 1
  const handleGradeV2 = async () => {
    if (!customTopic.trim() || !v2Outline.trim() || !v1Outline.trim()) return;
    setIsGradingV2(true);
    try {
      const res = await fetch('/api/gemini/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(apiKey ? { 'x-api-key': apiKey } : {}) },
        body: JSON.stringify({
          topic: customTopic,
          type: selectedGenreId,
          outlineBefore: v1Outline,
          outlineAfter: v2Outline,
          gradeBefore: v1Grade,
          model: selectedModel
        })
      });
      const data = await res.json();
      setComparison(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGradingV2(false);
    }
  };

  // Persists progress report back to profile history
  const handleSaveToPortfolio = () => {
    if (!customTopic.trim()) return;
    
    const submission: OutlineSubmission = {
      id: `outline_${Date.now()}`,
      studentId: 'student_an_5a22',
      studentName: 'Nguyễn Minh An',
      topic: customTopic,
      type: selectedGenreId,
      outlineBefore: v1Outline,
      gradeBefore: v1Grade || undefined,
      outlineAfter: v2Outline || undefined,
      gradeAfter: comparison ? {
        score: comparison.scoreAfter,
        criteriaScores: comparison.skillsAfter,
        feedback: {
          general: comparison.feedback.growthWords,
          strengths: v1Grade?.feedback.strengths || [],
          improvements: [comparison.feedback.reminders],
          nextSteps: 'Hãy thử luyện thêm cách tạo hình ảnh biểu cảm này cho các sự việc ngoài đời khác em nhé.'
        },
        checklist: v1Grade?.checklist.map(cl => ({...cl, status: true})) || []
      } : undefined,
      comparison: comparison || undefined,
      reflection: q1Changes.trim() ? {
        q1_changes: q1Changes,
        q2_reasons: q2Reasons,
        q3_learnings: q3Learnings
      } : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onOutlineSaved(submission);
    setIsSaved(true);
  };

  const handleReset = () => {
    setV1Outline('');
    setV1Grade(null);
    setV2Outline('');
    setComparison(null);
    setQ1Changes('');
    setQ2Reasons('');
    setQ3Learnings('');
    setIsSaved(false);
  };

  return (
    <div className="space-y-6">
      {/* Configuration Header Row */}
      <div className="p-6 bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/50 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:flex items-center gap-4 flex-1">
          {/* Genre select */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Lựa chọn dạng bài</label>
            <select
              id="genre-picker"
              value={selectedGenreId}
              onChange={(e) => {
                setSelectedGenreId(e.target.value as EssayType);
                setCustomTopic('');
                handleReset();
                setGeneratedResult(null);
              }}
              className="py-2.5 pl-3 pr-8 text-xs font-semibold text-neutral-700 bg-neutral-50 hover:bg-neutral-100 rounded-xl border border-neutral-100 focus:outline-none focus:ring-2 focus:ring-amber-300 outline-none transition cursor-pointer"
            >
              {SYLLABUS_DATA.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.emoji} {genre.title}
                </option>
              ))}
            </select>
          </div>

          {/* Custom topic typing */}
          <div className="flex flex-col space-y-1 flex-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Chủ đề bài viết của em</label>
            <div className="relative">
              <input
                id="topic-input"
                type="text"
                placeholder="Ví dụ: Tả cảnh sân trường buổi sáng mùa thu, kể câu chuyện gia đình..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full py-2.5 pl-3 pr-24 text-xs font-medium text-neutral-800 placeholder-neutral-400 bg-neutral-50 rounded-xl border border-neutral-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-300 transition"
              />
              <button
                id="quick-topic-btn"
                onClick={() => {
                  const randomTopic = activeGenre.topics[Math.floor(Math.random() * activeGenre.topics.length)];
                  setCustomTopic(randomTopic);
                }}
                className="absolute right-1.5 top-1.5 py-1 px-2.5 bg-neutral-200/70 hover:bg-neutral-300/80 text-neutral-700 rounded-lg text-[10px] font-bold tracking-wider uppercase transition cursor-pointer"
              >
                Đổi Đề mẫu 🎲
              </button>
            </div>
          </div>
        </div>

        {/* Outer navigation tab switchers */}
        <div className="flex bg-neutral-100/80 p-1 rounded-xl self-center border border-neutral-200/50">
          <button
            id="tab-creator"
            onClick={() => setActiveSubTab('create')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              activeSubTab === 'create'
                ? 'bg-white text-neutral-800 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            AI Gợi Ý Dàn Ý
          </button>
          <button
            id="tab-tracker"
            onClick={() => setActiveSubTab('track')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center space-x-1 ${
              activeSubTab === 'track'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sửa & Đo Tiến Bộ</span>
          </button>
              <button
                onClick={() => setActiveSubTab('chat')}
                className={`flex-1 py-2.5 text-center text-xs font-bold rounded-xl transition cursor-pointer ${
                  activeSubTab === 'chat'
                    ? 'bg-gradient-to-r from-purple-500 to-violet-500 text-white shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                💬 Cú Văn đồng hành
              </button>
        </div>
      </div>

      {/* SUB-TAB 1: AI Suggested Outline Builder */}
      {activeSubTab === 'create' && (
        <div className="space-y-6">
          <div className="p-6 bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/50 shadow-sm space-y-4">
            <div className="max-w-2xl">
              <h3 className="text-base font-bold text-neutral-800 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>Trợ lý xây dựng bản đồ ý tưởng</span>
              </h3>
              <p className="text-xs text-neutral-500 mt-1">
                Gõ đề tài của em ở ô trên và click nút dưới, AI sẽ nhận diện đặc tính, phân tích yêu cầu cốt lõi và kiến tạo một bản đồ ý tưởng khung sườn, từ khóa gợi ý cùng lưu ý tránh lỗi cụ thể.
              </p>
            </div>

            <button
              id="analyze-btn"
              disabled={!customTopic.trim() || isGenerating}
              onClick={handleGenerateAI}
              className={`px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-xs transition shadow-md hover:shadow-lg flex items-center space-x-2 cursor-pointer ${
                (!customTopic.trim() || isGenerating) && 'opacity-50 cursor-not-allowed'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>AI Đang nghiên cứu phân tích đề...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>AI Phân Tích Đề & Tạo Dàn Ý Gợi Ý 🚀</span>
                </>
              )}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {generatedResult && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Visual outline blocks (Left & Center, spanning 2 columns) */}
                <div className="lg:col-span-2 bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/30 shadow-sm p-6 space-y-6">
                  <div className="border-b border-neutral-100 pb-3">
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full uppercase">Bản đồ gợi ý ý tưởng</span>
                    <h4 className="text-lg font-bold text-neutral-800 mt-1.5 font-sans break-words">💡 Đề tài: {customTopic}</h4>
                  </div>

                  <div className="space-y-6">
                    {/* Mở bài */}
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Mở bài</span>
                      </div>
                      <div className="bg-amber-50/20 p-4 rounded-xl border border-amber-100/40 space-y-1.5 text-xs text-neutral-700">
                        {generatedResult.outline.mobi.map((item, idx) => (
                          <div key={idx} className="flex items-start">
                            <span className="text-amber-500 mr-2 font-mono">▸</span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Thân bài */}
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Thân bài</span>
                      </div>
                      <div className="bg-emerald-50/10 p-4 rounded-xl border border-emerald-100/30 space-y-2 text-xs text-neutral-700">
                        {generatedResult.outline.thanbi.map((item, idx) => (
                          <div key={idx} className="flex items-start">
                            <span className="text-emerald-500 mr-2 font-mono">▸</span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Kết bài */}
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Kết bài</span>
                      </div>
                      <div className="bg-purple-50/10 p-4 rounded-xl border border-purple-100/30 space-y-1.5 text-xs text-neutral-700">
                        {generatedResult.outline.ketbi.map((item, idx) => (
                          <div key={idx} className="flex items-start">
                            <span className="text-purple-500 mr-2 font-mono">▸</span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Requirements & errors summary (Right columns) */}
                <div className="space-y-6">
                  {/* Requirements box */}
                  <div className="bg-white/90 backdrop-blur-sm p-5 rounded-2xl border border-amber-100/30 shadow-sm space-y-3">
                    <h4 className="font-bold text-xs text-neutral-800 uppercase tracking-widest border-b border-neutral-100 pb-2">🎯 Yêu cầu trọng tâm đề bài</h4>
                    <ul className="space-y-2.5 text-xs text-neutral-600">
                      {generatedResult.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start text-neutral-700 leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-2 shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Vocabulary recommendations */}
                  <div className="bg-white/90 backdrop-blur-sm p-5 rounded-2xl border border-amber-100/30 shadow-sm space-y-3">
                    <h4 className="font-bold text-xs text-rose-800 uppercase tracking-widest border-b border-rose-50 pb-2">🌿 Từ khóa & Từ láy gợi ý</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {generatedResult.keywords.map((word) => (
                        <span key={word} className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-100 rounded-lg text-xs font-medium">
                          {word}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Common mistakes */}
                  <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100 space-y-3">
                    <h4 className="font-bold text-xs text-rose-800 uppercase tracking-widest border-b border-rose-100 pb-2">⚡ Điểm học sinh cần tránh</h4>
                    <div className="space-y-2 text-[11px] text-rose-900 leading-relaxed">
                      {generatedResult.errorsToAvoid.map((err, idx) => (
                        <div key={idx} className="flex items-start">
                          <span className="text-rose-500 font-bold mr-1.5">⚠</span>
                          <span>{err}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* SUB-TAB 2: Writing Growth Tracker (Interactive 1st Draft vs 2nd Draft) */}
      {activeSubTab === 'track' && (
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {!v1Grade ? (
              /* PANEL A: Submission of Edition 1 (Draft Lần 1) */
              <motion.div
                key="v1-submit"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/50 shadow-sm p-6 space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-neutral-800">Bước 1: Viết dàn ý dự thảo Lần 1</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Chuẩn bị dàn ý phác thảo cơ bản cho đề tài <strong className="text-amber-800">"{customTopic || 'Chưa đặt đề bài'}"</strong>. Không cần quá hoàn hảo, AI sẽ giúp em tìm điểm khuyết để nâng cấp!
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-neutral-400">
                    <span>Soạn thảo dàn ý sơ khai của em ở đây</span>
                    <span>tối thiểu nên ghi 3-4 dòng</span>
                  </div>
                  <textarea
                    id="v1-textarea"
                    rows={8}
                    placeholder="Ví dụ:&#13;Mở bài: Giới thiệu trường học vào buổi sáng ra chơi.&#13;Thân bài: Sân trường rất vui vẻ. Các em đá bóng, nhảy dây cùng nhau. Gió mát bóng cây xanh rì.&#13;Kết bài: Em rất mến sân trường của em."
                    value={v1Outline}
                    onChange={(e) => setV1Outline(e.target.value)}
                    className="w-full p-4 text-xs font-medium text-neutral-800 bg-neutral-50/50 rounded-2xl border border-neutral-200 outline-none focus:bg-white focus:ring-2 focus:ring-amber-400/80 transition"
                  />
                </div>

            {/* Sentence Transformer inline tool */}
            <SentenceTransformer genreId={selectedGenreId} apiKey={apiKey} selectedModel={selectedModel} />

                <div className="flex items-center space-x-3">
                  <button
                    id="grade-v1-btn"
                    disabled={!v1Outline.trim() || !customTopic.trim() || isGradingV1}
                    onClick={handleGradeV1}
                    className={`px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-xs transition shadow-md hover:shadow-lg flex items-center space-x-2 cursor-pointer ${
                      (!v1Outline.trim() || !customTopic.trim() || isGradingV1) && 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {isGradingV1 ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>AI Huấn luyện viên đang nghiên cứu...</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCheck className="w-4 h-4" />
                        <span>Nộp Dàn Ý Lần 1 & AI Chấm Điểm 📝</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setV1Outline(`Mở bài: Giới thiệu sân trường lúc ra chơi.
Thân bài:
- Sân trường lộng gió, rất đông bạn bè đùa nghịch.
- Các nhóm đá cầu, nhóm nhảy dây hò hét vang rộn.
Kết bài: Em yêu thích giờ ra chơi ở khu sân trường.`);
                    }}
                    className="text-[11px] text-neutral-500 hover:text-amber-700 border border-neutral-200 rounded-lg py-1.5 px-3 bg-white"
                  >
                    💡 Nhập mẫu thử nghiệm nhanh
                  </button>
                </div>
              </motion.div>
            ) : !comparison ? (
              /* PANEL B: Edition 1 Score Cards & Edit Screen for Edition 2 (Upgrades) */
              <motion.div
                key="v2-edit"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Score and Task challenges Column (1 Column) */}
                <div className="space-y-6">
                  {/* Score badge card */}
                  <div className="bg-white/90 backdrop-blur-sm p-6 rounded-2xl border border-amber-100/50 shadow-sm text-center space-y-4">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">Điểm số Lần 1</span>
                    <div className="inline-flex items-center justify-center w-28 h-28 rounded-full bg-gradient-to-br from-amber-50 to-orange-50 border-4 border-amber-200/60 shadow-md score-glow">
                      <span className="text-4xl font-extrabold text-amber-700 font-sans">{v1Grade.score}</span>
                      <span className="text-xs text-amber-500 font-medium self-end mb-4">/100</span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-neutral-800">
                        {v1Grade.score >= 80 ? 'Hạng Tốt' : 'Đạt yêu cầu - Cần cải tiến'}
                      </h4>
                      <p className="text-[11px] text-neutral-500 leading-relaxed px-2">
                        {v1Grade.feedback.general}
                      </p>
                    </div>

                    {/* Skill Breakdown Stars */}
                    <div className="text-left space-y-1.5 border-t border-neutral-100 pt-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[11px] text-neutral-500">Hiểu đề (20đ):</span>
                        <span className="font-bold text-neutral-700">{v1Grade.criteriaScores.understand}đ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-neutral-500">Bố cục (20đ):</span>
                        <span className="font-bold text-neutral-700">{v1Grade.criteriaScores.structure}đ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-neutral-500">Phát triển ý (25đ):</span>
                        <span className="font-bold text-neutral-700">{v1Grade.criteriaScores.development}đ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-neutral-500">Cảm súc (20đ):</span>
                        <span className="font-bold text-neutral-700">{v1Grade.criteriaScores.creativity}đ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-neutral-500">Logic (15đ):</span>
                        <span className="font-bold text-neutral-700">{v1Grade.criteriaScores.logic}đ</span>
                      </div>
                    </div>
                  </div>

                  {/* Specific Rubric Checklist */}
                  <div className="bg-white p-5 rounded-2xl border border-neutral-100 space-y-3">
                    <h4 className="font-bold text-xs text-neutral-800 uppercase tracking-widest border-b border-neutral-100 pb-2">📋 Kiểm kê tiêu chí dạng bài</h4>
                    <div className="space-y-2">
                      {v1Grade.checklist.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-neutral-50/50">
                          <span className="text-neutral-600 leading-snug">{item.name}</span>
                          <span className={`text-[10px] whitespace-nowrap font-bold px-2 py-0.5 rounded-full ${
                            item.status ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'
                          }`}>
                            {item.status ? 'Đã đạt ✓' : 'Chưa đạt ✘'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Growth upgrade arena (2 columns) */}
                <div className="lg:col-span-2 bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/30 shadow-sm p-6 space-y-5">
                  <div className="bg-amber-50/70 border border-amber-100 p-5 rounded-2xl space-y-2">
                    <div className="flex items-center space-x-2 text-amber-900">
                      <Award className="w-5 h-5 text-amber-600" />
                      <h4 className="font-bold text-xs uppercase tracking-wide">🎯 Nhiệm vụ nâng cấp dàn ý</h4>
                    </div>
                    <p className="text-xs text-amber-800 leading-relaxed font-medium">
                      {v1Grade.feedback.nextSteps}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[11px] text-neutral-600">
                      <div className="p-2.5 rounded-lg bg-white/80 border border-amber-100/50 space-y-1">
                        <strong className="text-emerald-700 block">✓ Điểm mạnh của em:</strong>
                        <ul className="list-disc pl-3 text-neutral-600 space-y-1">
                          {v1Grade.feedback.strengths.slice(0, 2).map((st, idx) => (
                            <li key={idx}>{st}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white/80 border border-amber-100/50 space-y-1">
                        <strong className="text-rose-700 block">⚠ Điểm cần cải thiện gấp:</strong>
                        <ul className="list-disc pl-3 text-neutral-600 space-y-1">
                          {v1Grade.feedback.improvements.slice(0, 2).map((imp, idx) => (
                            <li key={idx}>{imp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Multi edit panels comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Locked Draft v1 */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">Dự thảo Lần 1 (Đã khóa)</span>
                      <div className="w-full p-4 min-h-[180px] max-h-[300px] overflow-y-auto text-xs font-semibold text-neutral-500 bg-neutral-100 rounded-xl border border-neutral-100 whitespace-pre-wrap select-none leading-relaxed">
                        {v1Outline}
                      </div>
                    </div>

                    {/* Adjustable Draft v2 */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest block">Sửa đổi Lần 2 (Tiến bộ)</span>
                      <textarea
                        id="v2-textarea"
                        rows={10}
                        placeholder="Thêm các chi tiết, cảm xúc sinh động của riêng em vào đây để tăng hàng chục điểm!"
                        value={v2Outline}
                        onChange={(e) => setV2Outline(e.target.value)}
                        className="w-full p-4 text-xs font-semibold text-neutral-800 bg-amber-50/10 focus:bg-white rounded-xl border border-amber-200 focus:ring-2 focus:ring-amber-400 outline-none transition leading-relaxed min-h-[180px]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
                    <button
                      onClick={handleReset}
                      className="px-4 py-2 border border-neutral-200 text-neutral-500 hover:bg-neutral-50 text-xs rounded-xl transition cursor-pointer"
                    >
                      Bỏ nháp làm lại từ đầu
                    </button>

                    <button
                      id="grade-v2-btn"
                      disabled={!v2Outline.trim() || isGradingV2 || v2Outline === v1Outline}
                      onClick={handleGradeV2}
                      className={`px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-xs transition shadow-md hover:shadow-lg flex items-center space-x-2 cursor-pointer ${
                        (!v2Outline.trim() || isGradingV2 || v2Outline === v1Outline) && 'opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {isGradingV2 ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Mạng nơ-ron đang đo đạc đối sánh...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>AI Đánh Giá Phiên Bản 2 & Đo Tiến Bộ 📈</span>
                        </>
                      )}
                    </button>
                  </div>
                  {v2Outline === v1Outline && (
                    <p className="text-[10px] text-amber-600 text-right font-medium">
                      * Hãy thực tế gõ thêm chi tiết mới vào ô "Sửa đổi Lần 2" so với bản cũ để kích hoạt đo đạc sự thăng tiến!
                    </p>
                  )}
                </div>
              </motion.div>
            ) : (
              /* PANEL C: Double-Grade Detailed Progress Analytics Dashboard */
              <motion.div
                key="comparison-dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Score Growth Display Banner */}
                <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white p-6 md:p-8 rounded-3xl shadow-lg text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-center md:justify-start space-x-2 text-amber-100">
                      <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
                      <span className="text-xs font-bold uppercase tracking-widest">Growth Tracker Success</span>
                    </div>
                    <h3 className="text-xl md:text-2xl font-extrabold font-sans">📈 SỰ TIẾN BỘ CỦA EM</h3>
                    <p className="text-xs text-amber-50/95 max-w-xl leading-relaxed">
                      Huấn luyện viên AI hào hứng ghi nhận: Em đã dũng cảm nhận phản hồi, tư duy sửa đổi để kiến tạo dàn bài đạt chiều sâu vượt trội!
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 bg-amber-700/30 p-4 rounded-2xl border border-white/10 shrink-0">
                    <div className="text-center">
                      <span className="text-[10px] uppercase text-amber-200 tracking-wider block">Lần 1</span>
                      <span className="text-2xl font-bold line-through opacity-70">{comparison.scoreBefore}</span>
                    </div>
                    <ArrowRight className="w-5 h-5 text-amber-200" />
                    <div className="text-center font-sans">
                      <span className="text-[10px] uppercase text-amber-200 tracking-wider block">Lần 2</span>
                      <span className="text-4xl font-black text-amber-100">{comparison.scoreAfter}</span>
                    </div>
                    <div className="bg-emerald-500/90 text-white font-bold text-xs py-1.5 px-3 rounded-lg flex items-center shadow-xs">
                      +{comparison.scoreDiff} điểm 🎉
                    </div>
                  </div>
                </div>

                {/* Skills Before vs After comparison charts */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column: Skill Matrix Visualizers */}
                  <div className="bg-white p-6 rounded-2xl border border-neutral-100 space-y-5">
                    <h4 className="font-bold text-xs text-neutral-800 uppercase tracking-widest border-b border-neutral-100 pb-2">📊 Ma Trận Chỉ Số Kỹ Năng</h4>
                    
                    <div className="space-y-4">
                      {/* Hiểu đề */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-neutral-700">1. Hiểu đề & yêu cầu (20đ)</span>
                          <span className="text-amber-600 font-bold">{comparison.skillsBefore.understand} → {comparison.skillsAfter.understand}</span>
                        </div>
                        <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-neutral-300 rounded-full transition-all duration-300" style={{ width: `${(comparison.skillsBefore.understand / 20) * 100}%` }}></div>
                          <div className="absolute top-0 left-0 h-full bg-amber-500 rounded-full transition-all duration-300" style={{ width: `${(comparison.skillsAfter.understand / 20) * 100}%` }}></div>
                        </div>
                      </div>

                      {/* Bố cục */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-neutral-700">2. Bố cục 3 phần (20đ)</span>
                          <span className="text-amber-600 font-bold">{comparison.skillsBefore.structure} → {comparison.skillsAfter.structure}</span>
                        </div>
                        <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-neutral-300 rounded-full" style={{ width: `${(comparison.skillsBefore.structure / 20) * 100}%` }}></div>
                          <div className="absolute top-0 left-0 h-full bg-amber-500 rounded-full" style={{ width: `${(comparison.skillsAfter.structure / 20) * 100}%` }}></div>
                        </div>
                      </div>

                      {/* Phát triển ý */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-neutral-700">3. Phát triển ý chi tiết (25đ)</span>
                          <span className="text-amber-600 font-bold">{comparison.skillsBefore.development} → {comparison.skillsAfter.development}</span>
                        </div>
                        <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-neutral-300 rounded-full" style={{ width: `${(comparison.skillsBefore.development / 25) * 100}%` }}></div>
                          <div className="absolute top-0 left-0 h-full bg-emerald-500 rounded-full" style={{ width: `${(comparison.skillsAfter.development / 25) * 100}%` }}></div>
                        </div>
                      </div>

                      {/* Cảm xúc */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-neutral-700">4. Thể hiện xúc cảm & sáng tạo (20đ)</span>
                          <span className="text-emerald-600 font-bold">{comparison.skillsBefore.creativity} → {comparison.skillsAfter.creativity}</span>
                        </div>
                        <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-neutral-300 rounded-full" style={{ width: `${(comparison.skillsBefore.creativity / 20) * 100}%` }}></div>
                          <div className="absolute top-0 left-0 h-full bg-emerald-500 rounded-full" style={{ width: `${(comparison.skillsAfter.creativity / 20) * 100}%` }}></div>
                        </div>
                      </div>

                      {/* Logic */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-neutral-700">5. Logic bài viết (15đ)</span>
                          <span className="text-purple-600 font-bold">{comparison.skillsBefore.logic} → {comparison.skillsAfter.logic}</span>
                        </div>
                        <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 left-0 h-full bg-neutral-300 rounded-full" style={{ width: `${(comparison.skillsBefore.logic / 15) * 100}%` }}></div>
                          <div className="absolute top-0 left-0 h-full bg-purple-500 rounded-full" style={{ width: `${(comparison.skillsAfter.logic / 15) * 100}%` }}></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-neutral-50 rounded-xl space-y-1 border border-neutral-100 text-[10px] text-neutral-400">
                      <div className="flex items-center space-x-1.5"><div className="w-2.5 h-2.5 bg-neutral-300 rounded-xs"></div><span>Cấp độ bản phác Lần 1</span></div>
                      <div className="flex items-center space-x-1.5"><div className="w-2.5 h-2.5 bg-amber-500 rounded-xs"></div><span>Cấp độ cải thiện Lần 2 đạt đỉnh</span></div>
                    </div>
                  </div>

                  {/* Right Column: In-depth commentary & Before-after panel comparison (2 columns) */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Growth Commentary */}
                    <div className="bg-white p-6 rounded-2xl border border-neutral-100 space-y-4">
                      <div>
                        <h4 className="font-bold text-xs text-neutral-400 uppercase tracking-widest">🌱 Nhận xét chân dung tiến trình</h4>
                        <p className="text-xs text-neutral-700 font-medium leading-relaxed italic mt-2 bg-amber-50/20 p-4 rounded-xl border border-amber-100/30">
                          "{comparison.feedback.growthWords}"
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide">🏆 Điểm cải tiến nhảy vọt:</span>
                          <p className="text-xs text-neutral-600 leading-relaxed bg-emerald-50/30 p-3 rounded-lg border border-emerald-100/50">
                            {comparison.feedback.celebration}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">💡 Lưu ý rèn thêm chân trời mới:</span>
                          <p className="text-xs text-neutral-600 leading-relaxed bg-amber-50/30 p-3 rounded-lg border border-amber-100/50">
                            {comparison.feedback.reminders}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Step 5: Self-Reflection & Evaluation prompts (Value-Add "Vinschool Reflection" concept) */}
                    <div className="bg-white p-6 rounded-2xl border border-neutral-100 space-y-4">
                      <div className="border-b border-neutral-100 pb-2">
                        <h4 className="font-extrabold text-sm text-neutral-800 uppercase tracking-wide flex items-center space-x-2">
                          <Star className="w-5 h-5 text-amber-500 fill-amber-500 animate-pulse" />
                          <span>Phiếu tự ngẫm để thăng hạng (Reflection Log)</span>
                        </h4>
                        <p className="text-xs text-neutral-500 mt-1">
                          Hãy viết ngắn gọn 3 câu đúc kết tự nhận thức để thấu đạt chuyển đổi viết lách sâu sắc!
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-neutral-600">1. Em đã thay đổi hay thêm bộc lộ/chi tiết gì so với lúc đầu?</label>
                          <input
                            id="reflection-q1"
                            type="text"
                            placeholder="Ví dụ: Em đã thêm âm thanh trẻ em chơi đá bóng hò reo chân thực dưới nắng gắt..."
                            value={q1Changes}
                            onChange={(e) => setQ1Changes(e.target.value)}
                            className="w-full p-2.5 text-xs text-neutral-700 bg-neutral-50 rounded-lg border border-neutral-200 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 outline-none transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-neutral-600">2. Thay đổi đó giúp gì cho bài tốt lên thế nào?</label>
                          <input
                            id="reflection-q2"
                            type="text"
                            placeholder="Ví dụ: Giúp người đọc ngỡ ngàng cảm thấy sân trường tràn trề nhựa sống chứ không khô khan..."
                            value={q2Reasons}
                            onChange={(e) => setQ2Reasons(e.target.value)}
                            className="w-full p-2.5 text-xs text-neutral-700 bg-neutral-50 rounded-lg border border-neutral-200 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 outline-none transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-neutral-600">3. Điểm gì em cần mài giũa sâu sắc hơn vào lần viết sau?</label>
                          <input
                            id="reflection-q3"
                            type="text"
                            placeholder="Ví dụ: Lần sau em sẽ chú ý viết kỹ hơn đoạn kết khép lại tâm tư ấm lòng..."
                            value={q3Learnings}
                            onChange={(e) => setQ3Learnings(e.target.value)}
                            className="w-full p-2.5 text-xs text-neutral-700 bg-neutral-50 rounded-lg border border-neutral-200 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 outline-none transition"
                          />
                        </div>
                      </div>

                      {/* Finish interactions */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-neutral-100">
                        <button
                          onClick={handleReset}
                          className="px-4 py-2 border border-neutral-200 text-neutral-500 hover:text-neutral-700 text-xs rounded-xl transition cursor-pointer"
                        >
                          Lập Dàn Ý Mới Khác
                        </button>

                        <div className="flex space-x-3 w-full sm:w-auto">
                          <button
                            id="save-portfolio-btn"
                            disabled={!q1Changes.trim() || !q2Reasons.trim() || !q3Learnings.trim() || isSaved}
                            onClick={handleSaveToPortfolio}
                            className={`w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-extrabold rounded-xl text-xs transition shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer ${
                              (!q1Changes.trim() || !q2Reasons.trim() || !q3Learnings.trim() || isSaved) && 'opacity-65 cursor-not-allowed'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Đã Lưu Vào Portfolio Của Em 🎉</span>
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4" />
                                <span>Lưu Dàn Ý & Hoàn Tất Hoạt Động 💾</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      {!isSaved && (!q1Changes.trim() || !q2Reasons.trim() || !q3Learnings.trim()) && (
                        <p className="text-[10px] text-amber-700 font-medium text-right italic">
                          * Hoàn thành viết Phiếu tự ngẫm 3 câu ngắn ở trên để kích hoạt nút Lưu & nhận Huy hiệu tiến hóa!
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

        {activeSubTab === 'chat' && (
          <AIChatScaffold
            topic={customTopic}
            genreId={selectedGenreId}
            apiKey={apiKey}
            selectedModel={selectedModel}
          />
        )}
    </div>
  );
}
