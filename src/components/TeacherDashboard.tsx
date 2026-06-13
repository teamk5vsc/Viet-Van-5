import React, { useState } from 'react';
import { ClassInfo, StudentEntry } from '../types';
import { 
  Users, Award, AlertTriangle, CheckCircle, BarChart, 
  BookOpen, ChevronRight, Star, HelpCircle, FileText, Printer, Mail,
  Settings, Key, UserPlus, Trash2, Save, Edit3, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Emoji avatars for students
const AVATAR_OPTIONS = ['🎒', '⚽', '🎨', '🌸', '🤖', '🦋', '🎵', '🌟', '🐶', '🐱', '🦁', '🐻', '🎯', '📚', '✈️', '🚀'];

interface TeacherDashboardProps {
  apiKey: string;
  selectedModel: string;
  onOpenSettings: () => void;
  classInfo: ClassInfo | null;
  onSaveClass: (info: ClassInfo) => void;
}

export default function TeacherDashboard({ apiKey, selectedModel, onOpenSettings, classInfo, onSaveClass }: TeacherDashboardProps) {
  // Class setup state
  const [isEditing, setIsEditing] = useState(!classInfo);
  const [className, setClassName] = useState(classInfo?.className || '');
  const [schoolName, setSchoolName] = useState(classInfo?.schoolName || '');
  const [studentNames, setStudentNames] = useState(
    classInfo?.students.map(s => s.name).join('\n') || ''
  );
  
  // Student detail view
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [reportSuccessMsg, setReportSuccessMsg] = useState<string | null>(null);

  const handleSaveClass = () => {
    if (!className.trim()) return;
    const names = studentNames.split('\n').map(n => n.trim()).filter(n => n.length > 0);
    const existingStudents = classInfo?.students || [];
    
    const students: StudentEntry[] = names.map((name, idx) => {
      // Keep existing student's ID and avatar if name matches
      const existing = existingStudents.find(s => s.name === name);
      return existing || {
        id: `student_${Date.now()}_${idx}`,
        name,
        avatar: AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length],
      };
    });

    const info: ClassInfo = {
      className: className.trim(),
      schoolName: schoolName.trim(),
      students,
      createdAt: classInfo?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveClass(info);
    setIsEditing(false);
  };

  const handleSendToParent = (name: string) => {
    setReportSuccessMsg(`Đã gửi thư báo cáo năng lực của em ${name} tới phụ huynh thành công!`);
    setTimeout(() => setReportSuccessMsg(null), 5000);
  };

  // Get student submissions from localStorage
  const getStudentSubmissions = (studentId: string) => {
    const saved = localStorage.getItem(`vm5_submissions_${studentId}`);
    return saved ? JSON.parse(saved) : [];
  };

  const selectedStudent = classInfo?.students.find(s => s.id === selectedStudentId) || null;
  const selectedSubmissions = selectedStudent ? getStudentSubmissions(selectedStudent.id) : [];
  const selectedAvgScore = selectedSubmissions.length > 0 
    ? Math.round(selectedSubmissions.reduce((acc: number, s: any) => acc + (s.gradeAfter?.score || s.gradeBefore?.score || 0), 0) / selectedSubmissions.length)
    : 0;

  // Class-wide stats
  const allStudentStats = classInfo?.students.map(s => {
    const subs = getStudentSubmissions(s.id);
    const scores = subs.map((sub: any) => sub.gradeAfter?.score || sub.gradeBefore?.score || 0).filter((sc: number) => sc > 0);
    const avg = scores.length > 0 ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : 0;
    return { ...s, submissions: subs, avgScore: avg, count: subs.length };
  }) || [];

  const classAvg = allStudentStats.length > 0 && allStudentStats.some(s => s.count > 0)
    ? Math.round(allStudentStats.filter(s => s.count > 0).reduce((acc, s) => acc + s.avgScore, 0) / allStudentStats.filter(s => s.count > 0).length)
    : 0;
  const totalSubmissions = allStudentStats.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="space-y-6 p-1 md:p-4">
      {/* ===== CLASS SETUP / EDIT ===== */}
      {isEditing ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/90 backdrop-blur-sm rounded-2xl border border-amber-100/50 shadow-sm p-6 space-y-5 max-w-2xl mx-auto"
        >
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-2xl">🏫</div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-neutral-800">
                {classInfo ? 'Chỉnh sửa lớp học' : 'Thiết lập lớp học'}
              </h2>
              <p className="text-xs text-neutral-500">Nhập thông tin lớp và danh sách học sinh để bắt đầu quản lý</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">📝 Tên lớp <span className="text-red-400">*</span></label>
              <input
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="VD: 5A22"
                className="w-full py-2.5 px-4 text-sm rounded-xl border border-neutral-200 focus:border-amber-400 focus:outline-none bg-neutral-50 focus:bg-white transition"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">🏫 Trường</label>
              <input
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="VD: Vinschool Central Park"
                className="w-full py-2.5 px-4 text-sm rounded-xl border border-neutral-200 focus:border-amber-400 focus:outline-none bg-neutral-50 focus:bg-white transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-neutral-700">👥 Danh sách học sinh <span className="text-neutral-400">(mỗi em 1 dòng)</span></label>
            <textarea
              value={studentNames}
              onChange={(e) => setStudentNames(e.target.value)}
              placeholder={"Nguyễn Văn A\nTrần Thị B\nLê Văn C\n..."}
              rows={8}
              className="w-full py-3 px-4 text-sm rounded-xl border border-neutral-200 focus:border-amber-400 focus:outline-none bg-neutral-50 focus:bg-white transition font-mono leading-relaxed resize-none"
            />
            <p className="text-[10px] text-neutral-400">
              {studentNames.split('\n').filter(n => n.trim()).length} học sinh đã nhập
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleSaveClass}
              disabled={!className.trim()}
              className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-sm transition shadow-md hover:shadow-lg cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Lưu lớp học</span>
            </button>
            {classInfo && (
              <button
                onClick={() => setIsEditing(false)}
                className="py-3 px-6 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl text-sm transition cursor-pointer"
              >
                Hủy
              </button>
            )}
          </div>
        </motion.div>
      ) : classInfo ? (
        /* ===== CLASS DASHBOARD ===== */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar: Class stats */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white/90 backdrop-blur-sm p-5 rounded-2xl border border-blue-100/30 shadow-sm space-y-4">
              <div className="flex items-center justify-between text-neutral-800 border-b border-neutral-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Users className="w-5 h-5 text-amber-600" />
                  <h3 className="font-extrabold text-sm uppercase tracking-wide">{classInfo.className}</h3>
                </div>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1.5 hover:bg-neutral-100 rounded-lg transition cursor-pointer"
                  title="Chỉnh sửa lớp"
                >
                  <Edit3 className="w-4 h-4 text-neutral-400" />
                </button>
              </div>
              {classInfo.schoolName && (
                <p className="text-[10px] text-neutral-400 font-medium -mt-2">🏫 {classInfo.schoolName}</p>
              )}

              <div className="space-y-3">
                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                  <span className="text-xs text-neutral-500 font-semibold">Tổng số học sinh:</span>
                  <span className="text-sm font-black text-neutral-800">{classInfo.students.length} em</span>
                </div>
                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                  <span className="text-xs text-neutral-500 font-semibold">Điểm TB lớp:</span>
                  <span className="text-sm font-black text-amber-700">{classAvg > 0 ? `${classAvg}/100đ` : 'Chưa có'}</span>
                </div>
                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                  <span className="text-xs text-neutral-500 font-semibold">Tổng bài luyện tập:</span>
                  <span className="text-sm font-black text-emerald-600">{totalSubmissions} bài</span>
                </div>
              </div>
            </div>
          </div>

          {/* Center: Student roster table */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-blue-100/30 shadow-sm p-6 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-neutral-800">Bảng theo sát năng lực từng học sinh</h3>
                <p className="text-xs text-neutral-500 mt-1">Dữ liệu thực từ các lần luyện tập của học trò trên app.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-neutral-700 min-w-[450px]">
                  <thead className="text-[10px] uppercase font-bold text-neutral-400 bg-neutral-50/70 border-b border-neutral-200/50">
                    <tr>
                      <th className="p-3">Học sinh</th>
                      <th className="p-3">Điểm TB</th>
                      <th className="p-3">Số bài</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {allStudentStats.map((student) => {
                      const isSelected = selectedStudentId === student.id;
                      return (
                        <tr 
                          key={student.id}
                          onClick={() => setSelectedStudentId(student.id)}
                          className={`hover:bg-neutral-50/50 transition cursor-pointer ${
                            isSelected ? 'bg-amber-50/40 text-amber-900' : ''
                          }`}
                        >
                          <td className="p-3 flex items-center space-x-2 font-bold">
                            <span className="text-xl">{student.avatar}</span>
                            <span>{student.name}</span>
                          </td>
                          <td className="p-3">
                            {student.avgScore > 0 ? (
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                student.avgScore >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {student.avgScore}đ
                              </span>
                            ) : (
                              <span className="text-neutral-400 text-[10px]">—</span>
                            )}
                          </td>
                          <td className="p-3 font-semibold text-neutral-600">{student.count > 0 ? `${student.count} bài` : '—'}</td>
                          <td className="p-3">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              student.count >= 3 ? 'bg-emerald-100 text-emerald-700' :
                              student.count > 0 ? 'bg-amber-100 text-amber-700' :
                              'bg-neutral-100 text-neutral-500'
                            }`}>
                              {student.count >= 3 ? 'Tích cực' : student.count > 0 ? 'Đang luyện' : 'Chưa bắt đầu'}
                            </span>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedStudentId(student.id); }}
                              className="px-2.5 py-1 bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-600 hover:text-neutral-900 rounded-lg text-[10px] font-bold transition select-none cursor-pointer"
                            >
                              Xem chi tiết 🔎
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected student detail */}
            <AnimatePresence mode="wait">
              {selectedStudent && (
                <motion.div
                  key={selectedStudent.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-white/90 backdrop-blur-sm rounded-2xl border border-blue-100/30 shadow-sm p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between border-b border-neutral-100 pb-3 gap-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl bg-neutral-100 p-2 rounded-xl">{selectedStudent.avatar}</span>
                      <div>
                        <h4 className="text-sm font-extrabold text-neutral-800">{selectedStudent.name}</h4>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          Điểm TB: <strong className="text-amber-600">{selectedAvgScore > 0 ? `${selectedAvgScore}/100đ` : 'Chưa có'}</strong> • {selectedSubmissions.length} bài luyện tập
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSendToParent(selectedStudent.name)}
                      className="flex items-center space-x-1 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold rounded-xl text-xs transition shadow-md cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Gửi thư phụ huynh 📧</span>
                    </button>
                  </div>

                  {reportSuccessMsg && (
                    <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-900 font-extrabold text-xs">✓ {reportSuccessMsg}</div>
                  )}

                  {selectedSubmissions.length > 0 ? (
                    <div className="space-y-2">
                      <h5 className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Lịch sử luyện tập</h5>
                      {selectedSubmissions.map((sub: any, idx: number) => (
                        <div key={idx} className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-100 flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-xs font-bold text-neutral-800">{sub.topic}</p>
                            <p className="text-[10px] text-neutral-400">{new Date(sub.createdAt).toLocaleDateString('vi-VN')}</p>
                          </div>
                          <div className="flex items-center space-x-3">
                            {sub.gradeBefore && (
                              <span className="text-[10px] font-bold text-neutral-500">V1: {sub.gradeBefore.score}đ</span>
                            )}
                            {sub.gradeAfter && (
                              <span className="text-[10px] font-bold text-emerald-600">V2: {sub.gradeAfter.score}đ</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-neutral-400">
                      <span className="text-3xl block mb-2">📝</span>
                      <p className="text-xs">Em {selectedStudent.name} chưa có bài luyện tập nào.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ===== SYSTEM SETTINGS ===== */}
          <div className="lg:col-span-4">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-blue-100/30 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                    <Settings className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-800">⚙️ Cài đặt hệ thống AI</h3>
                    <p className="text-[11px] text-neutral-500">Quản lý API Key và Model AI cho ứng dụng</p>
                  </div>
                </div>
                <button
                  onClick={onOpenSettings}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-xs transition shadow-md hover:shadow-lg cursor-pointer flex items-center space-x-2"
                >
                  <Key className="w-4 h-4" />
                  <span>Cấu hình API Key & Model</span>
                </button>
              </div>
              <div className="flex items-center space-x-4 pt-2 border-t border-neutral-100">
                <div className="flex items-center space-x-2">
                  <span className={`w-2 h-2 rounded-full ${apiKey ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <span className="text-xs text-neutral-600">
                    {apiKey ? 'API Key đã cấu hình ✓' : '⚠️ Chưa có API Key — đang chạy chế độ mô phỏng'}
                  </span>
                </div>
                <span className="text-xs text-neutral-400">|</span>
                <span className="text-xs text-neutral-500">Model: <span className="font-semibold text-neutral-700">{selectedModel}</span></span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
