
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Check, CheckCircle2, Circle, ClipboardList, Cloud,
  FileText, LayoutDashboard, LogOut, Moon, Plus, Sun, Target,
  Trash2, ChevronRight, ChevronLeft, Sparkles
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Task = {
  id: string;
  title: string;
  date: string;
  priority: string;
  done: boolean;
};

type Note = {
  id: string;
  title: string;
  body: string;
  date: string;
};

type Summary = {
  id: string;
  date: string;
  done: string;
  pending: string;
  reflection: string;
};

type CloudData = {
  tasks: Task[];
  notes: Note[];
  summaries: Summary[];
};

type CloudTaskRow = {
  id: string;
  title: string;
  task_date: string;
  priority: string;
  done: boolean;
};

type CloudNoteRow = {
  id: string;
  title: string;
  body: string;
  note_date: string;
};

type CloudSummaryRow = {
  id: string;
  summary_date: string;
  done_text: string;
  pending_text: string;
  reflection: string;
};

type TaskComposerProps = {
  title: string;
  setTitle: (value: string) => void;
  priority: string;
  setPriority: (value: string) => void;
  add: () => Promise<void>;
  saving: boolean;
};

type TaskListProps = {
  tasks: Task[];
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

type NoteComposerProps = {
  title: string;
  setTitle: (value: string) => void;
  body: string;
  setBody: (value: string) => void;
  add: () => Promise<void>;
  saving: boolean;
};

const emptyData: CloudData = {
  tasks: [],
  notes: [],
  summaries: [],
};

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const uid = () => crypto.randomUUID();

const cacheKey = (userId: string) => `cloud:${userId}:data`;

function readCache(userId: string): CloudData {
  try {
    const value = localStorage.getItem(cacheKey(userId));
    if (!value) return emptyData;

    const parsed = JSON.parse(value);

    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      summaries: Array.isArray(parsed.summaries) ? parsed.summaries : [],
    };
  } catch {
    return emptyData;
  }
}

function writeCache(userId: string, data: CloudData) {
  try {
    localStorage.setItem(cacheKey(userId), JSON.stringify(data));
  } catch {
    // التخزين المحلي اختياري؛ قاعدة البيانات هي المصدر الأساسي.
  }
}

export default function Home() {
  const [date, setDate] = useState(todayISO());
  const [tab, setTab] = useState("home");
  const [dark, setDark] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("متوسطة");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  const [summaryDone, setSummaryDone] = useState("");
  const [summaryPending, setSummaryPending] = useState("");
  const [summaryReflection, setSummaryReflection] = useState("");

  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");

  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isConfigured = !!supabase;

  const selectedTasks = useMemo(
    () => tasks.filter((t) => t.date === date),
    [tasks, date]
  );

  const selectedNotes = useMemo(
    () => notes.filter((n) => n.date === date),
    [notes, date]
  );

  const completed = selectedTasks.filter((t) => t.done).length;
  const currentSummary = summaries.find((s) => s.date === date);

  const currentData = (): CloudData => ({
    tasks,
    notes,
    summaries,
  });

  function updateCache(next: CloudData) {
    if (userId) writeCache(userId, next);
  }

  // تحميل بيانات الحساب الحالي فقط.
  async function loadCloudData(id: string) {
    if (!supabase) return;

    const [t, n, s] = await Promise.all([
      supabase.from("cloud_tasks").select("*").order("task_date", { ascending: false }),
      supabase.from("cloud_notes").select("*").order("note_date", { ascending: false }),
      supabase.from("cloud_summaries").select("*").order("summary_date", { ascending: false }),
    ]);

    if (t.error || n.error || s.error) {
      console.error("Cloud loading error:", t.error, n.error, s.error);

      const cached = readCache(id);
      setTasks(cached.tasks);
      setNotes(cached.notes);
      setSummaries(cached.summaries);
      setMessage("تعذر تحميل بعض البيانات من السحابة. يتم عرض النسخة المحفوظة على هذا الجهاز.");
      return;
    }

    const next: CloudData = {
      tasks: (t.data ?? []).map((x: CloudTaskRow) => ({
        id: x.id,
        title: x.title,
        date: x.task_date,
        priority: x.priority,
        done: x.done,
      })),

      notes: (n.data ?? []).map((x: CloudNoteRow) => ({
        id: x.id,
        title: x.title,
        body: x.body,
        date: x.note_date,
      })),

      summaries: (s.data ?? []).map((x: CloudSummaryRow) => ({
        id: x.id,
        date: x.summary_date,
        done: x.done_text,
        pending: x.pending_text,
        reflection: x.reflection,
      })),
    };

    setTasks(next.tasks);
    setNotes(next.notes);
    setSummaries(next.summaries);
    writeCache(id, next);
    setMessage("");
  }

  // فحص جلسة المستخدم ومتابعة تسجيل الدخول والخروج.
  useEffect(() => {
    const savedTheme = localStorage.getItem("cloud-theme");
    setDark(savedTheme === "dark");

    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    async function initialize() {
      const { data, error } = await supabase!.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage("تعذر التحقق من جلسة الدخول.");
        setLoading(false);
        return;
      }

      const user = data.session?.user;

      if (user) {
        setUserId(user.id);
        setUserEmail(user.email ?? "");
        await loadCloudData(user.id);
      }

      if (active) setLoading(false);
    }

    void initialize();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        const user = session?.user;

        if (user) {
          setUserId(user.id);
          setUserEmail(user.email ?? "");
          setMessage("");
          void loadCloudData(user.id);
        } else {
          setUserId("");
          setUserEmail("");
          setTasks([]);
          setNotes([]);
          setSummaries([]);
          setMessage("");
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("cloud-theme", dark ? "dark" : "light");
  }, [dark]);

  // تحديث حقول الملخص عند تغيير اليوم أو بيانات الملخص.
  useEffect(() => {
    setSummaryDone(currentSummary?.done ?? "");
    setSummaryPending(currentSummary?.pending ?? "");
    setSummaryReflection(currentSummary?.reflection ?? "");
  }, [
    date,
    currentSummary?.done,
    currentSummary?.pending,
    currentSummary?.reflection,
  ]);

  async function authenticate() {
    if (!supabase) {
      setMessage("إعدادات Supabase غير موجودة. راجع ملف .env.local.");
      return;
    }

    if (!authEmail.trim() || !authPassword) {
      setMessage("اكتب البريد الإلكتروني وكلمة المرور.");
      return;
    }

    if (authMode === "signup" && authPassword !== authPasswordConfirm) {
      setMessage("كلمتا المرور غير متطابقتين.");
      return;
    }

    if (authMode === "signup" && authPassword.length < 6) {
      setMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    setSaving(true);
    setMessage("جارٍ تنفيذ الطلب...");

    try {
      const result =
        authMode === "login"
          ? await supabase.auth.signInWithPassword({
              email: authEmail.trim(),
              password: authPassword,
            })
          : await supabase.auth.signUp({
              email: authEmail.trim(),
              password: authPassword,
              options: {
                data: { full_name: authName.trim() },
              },
            });

      if (result.error) {
        setMessage(result.error.message);
      } else if (authMode === "signup" && !result.data.session) {
        setMessage("تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.");
      } else {
        setMessage("تم بنجاح.");
      }
    } catch {
      setMessage("حدث خطأ أثناء الاتصال. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    if (!supabase) return;

    setSaving(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage("تعذر تسجيل الخروج: " + error.message);
    } else {
      setUserId("");
      setUserEmail("");
      setTasks([]);
      setNotes([]);
      setSummaries([]);
      setTab("home");
      setMessage("");
    }

    setSaving(false);
  }

  // إضافة مهمة إلى قاعدة البيانات.
  async function addTask() {
    if (!taskTitle.trim() || !supabase || !userId) return;

    const item: Task = {
      id: uid(),
      title: taskTitle.trim(),
      date,
      priority: taskPriority,
      done: false,
    };

    setSaving(true);

    const { error } = await supabase.from("cloud_tasks").insert({
      id: item.id,
      user_id: userId,
      title: item.title,
      task_date: item.date,
      priority: item.priority,
      done: item.done,
    });

    if (error) {
      setMessage("تعذر حفظ المهمة: " + error.message);
    } else {
      const next = [item, ...tasks];
      setTasks(next);
      updateCache({ ...currentData(), tasks: next });
      setTaskTitle("");
      setMessage("تمت إضافة المهمة بنجاح.");
    }

    setSaving(false);
  }

  async function toggleTask(id: string) {
    if (!supabase || !userId) return;

    const item = tasks.find((t) => t.id === id);
    if (!item) return;

    const nextDone = !item.done;

    const { error } = await supabase
      .from("cloud_tasks")
      .update({ done: nextDone })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setMessage("تعذر تحديث المهمة: " + error.message);
      return;
    }

    const next = tasks.map((t) =>
      t.id === id ? { ...t, done: nextDone } : t
    );

    setTasks(next);
    updateCache({ ...currentData(), tasks: next });
  }

  async function deleteTask(id: string) {
    if (!supabase || !userId) return;

    const { error } = await supabase
      .from("cloud_tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setMessage("تعذر حذف المهمة: " + error.message);
      return;
    }

    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    updateCache({ ...currentData(), tasks: next });
    setMessage("تم حذف المهمة.");
  }

  async function addNote() {
    if ((!noteTitle.trim() && !noteBody.trim()) || !supabase || !userId) return;

    const item: Note = {
      id: uid(),
      title: noteTitle.trim() || "ملاحظة جديدة",
      body: noteBody.trim(),
      date,
    };

    setSaving(true);

    const { error } = await supabase.from("cloud_notes").insert({
      id: item.id,
      user_id: userId,
      title: item.title,
      body: item.body,
      note_date: item.date,
    });

    if (error) {
      setMessage("تعذر حفظ الملاحظة: " + error.message);
    } else {
      const next = [item, ...notes];
      setNotes(next);
      updateCache({ ...currentData(), notes: next });
      setNoteTitle("");
      setNoteBody("");
      setMessage("تم حفظ الملاحظة.");
    }

    setSaving(false);
  }

  async function deleteNote(id: string) {
    if (!supabase || !userId) return;

    const { error } = await supabase
      .from("cloud_notes")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setMessage("تعذر حذف الملاحظة: " + error.message);
      return;
    }

    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    updateCache({ ...currentData(), notes: next });
    setMessage("تم حذف الملاحظة.");
  }

  async function saveSummary() {
    if (!supabase || !userId) return;

    const item: Summary = {
      id: currentSummary?.id ?? uid(),
      date,
      done: summaryDone,
      pending: summaryPending,
      reflection: summaryReflection,
    };

    setSaving(true);

    const { error } = await supabase.from("cloud_summaries").upsert(
      {
        id: item.id,
        user_id: userId,
        summary_date: item.date,
        done_text: item.done,
        pending_text: item.pending,
        reflection: item.reflection,
      },
      { onConflict: "id" }
    );

    if (error) {
      setMessage("تعذر حفظ الملخص: " + error.message);
    } else {
      const next = [
        item,
        ...summaries.filter((s) => s.date !== date),
      ];

      setSummaries(next);
      updateCache({ ...currentData(), summaries: next });
      setMessage("تم حفظ الملخص اليومي بنجاح.");
    }

    setSaving(false);
  }

  function changeDate(delta: number) {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + delta);

    setDate(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }

  const nav = [
    { id: "home", label: "الرئيسية", icon: LayoutDashboard },
    { id: "tasks", label: "مهامي", icon: ClipboardList },
    { id: "notes", label: "الملاحظات", icon: FileText },
    { id: "summary", label: "الملخص اليومي", icon: Target },
  ];

  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const shell = dark ? "app dark" : "app";

  if (loading) {
    return (
      <main className={shell}>
        <div className="loading">CLOUD</div>
      </main>
    );
  }

  if (!userEmail) {
    return (
      <main className={`auth-page ${dark ? "dark" : ""}`}>
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon"><Cloud size={30} /></div>
            <b>CLOUD</b>
            <span>YOUR PERSONAL DAILY SPACE</span>
          </div>

          <div className="auth-welcome">
            <span className="auth-kicker">مساحتك اليومية تبدأ من هنا</span>
            <h1>{authMode === "login" ? "أهلاً بعودتك 👋" : "أنشئ حسابك الجديد"}</h1>
            <p>
              {authMode === "login"
                ? "سجّل دخولك علشان تتابع مهامك وملاحظاتك."
                : "حساب واحد يجمع مهامك وأفكارك وملخصاتك."}
            </p>
          </div>

          <form
            className="auth-form"
            onSubmit={(e) => {
              e.preventDefault();
              void authenticate();
            }}
          >
            {authMode === "signup" && (
              <label>
                الاسم الكامل
                <input
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="اكتب اسمك"
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label>
              البريد الإلكتروني
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              كلمة المرور
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
            </label>

            {authMode === "signup" && (
              <label>
                تأكيد كلمة المرور
                <input
                  type="password"
                  value={authPasswordConfirm}
                  onChange={(e) => setAuthPasswordConfirm(e.target.value)}
                  placeholder="اكتب كلمة المرور مرة أخرى"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>
            )}

            <button className="auth-submit" type="submit" disabled={saving}>
              {saving
                ? "جارٍ التنفيذ..."
                : authMode === "login"
                ? "تسجيل الدخول"
                : "إنشاء الحساب"}
            </button>
          </form>

          {message && <div className="auth-message">{message}</div>}

          {!isConfigured && (
            <div className="auth-warning">
              تسجيل الدخول يحتاج إعداد Supabase أولاً. راجع ملف .env.local.
            </div>
          )}

          <div className="auth-switch">
            {authMode === "login" ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setMessage("");
              }}
            >
              {authMode === "login" ? "إنشاء حساب جديد" : "تسجيل الدخول"}
            </button>
          </div>

          <button className="auth-theme" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
            {dark ? "الوضع الفاتح" : "الوضع الداكن"}
          </button>
        </section>

        <div className="auth-footer">
          © {new Date().getFullYear()} CLOUD · نظّم يومك بطريقتك
        </div>
      </main>
    );
  }

  return (
    <main className={shell}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Cloud size={23} /></div>
          <div>
            <b>CLOUD</b>
            <small>DAILY PLANNER</small>
          </div>
        </div>

        <div className="nav-label">القائمة الرئيسية</div>

        <nav>
          {nav.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="tip">
            <Sparkles size={17} />
            <b>خطوة صغيرة كل يوم</b>
            <p>الاستمرار هو سر الإنجاز.</p>
          </div>

          <button className="nav-item" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}
            <span>{dark ? "الوضع الفاتح" : "الوضع الداكن"}</span>
          </button>

          <button className="nav-item" onClick={logout} disabled={saving}>
            <LogOut size={19} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div>
            <div className="eyebrow">مساحتك اليومية</div>
            <h1>
              {tab === "home"
                ? "أهلاً بيوم جديد 👋"
                : nav.find((n) => n.id === tab)?.label}
            </h1>
          </div>

          <div className="top-actions">
            <label className="date-input">
              <CalendarDays size={17} />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>

            <button
              className="theme-btn"
              onClick={() => setDark(!dark)}
              aria-label="تغيير المظهر"
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <div className="avatar">
              {userEmail.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {message && (
          <div className="auth-strip">
            <small className="form-message">{message}</small>
          </div>
        )}

        <div className="date-heading">
          <div>
            <span>التاريخ المحدد</span>
            <h2>{dateLabel}</h2>
          </div>

          <div className="date-arrows">
            <button onClick={() => changeDate(1)} aria-label="اليوم التالي">
              <ChevronRight size={18} />
            </button>
            <button onClick={() => changeDate(-1)} aria-label="اليوم السابق">
              <ChevronLeft size={18} />
            </button>
          </div>
        </div>

        {tab === "home" && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue"><ClipboardList /></div>
                <span>إجمالي المهام</span>
                <strong>{selectedTasks.length}</strong>
                <small>في التاريخ المحدد</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green"><CheckCircle2 /></div>
                <span>مهام مكتملة</span>
                <strong>{completed}</strong>
                <small>أحسنت، استمر!</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange"><Target /></div>
                <span>مهام متبقية</span>
                <strong>{selectedTasks.length - completed}</strong>
                <small>خطوة بخطوة</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple"><FileText /></div>
                <span>ملاحظات اليوم</span>
                <strong>{selectedNotes.length}</strong>
                <small>أفكارك في مكان واحد</small>
              </div>
            </div>

            <div className="content-grid">
              <section className="panel task-panel">
                <div className="panel-head">
                  <div>
                    <h3>مهام اليوم</h3>
                    <p>رتّب أولوياتك وابدأ التنفيذ</p>
                  </div>
                  <button className="small-link" onClick={() => setTab("tasks")}>
                    عرض الكل
                  </button>
                </div>

                <TaskComposer
                  title={taskTitle}
                  setTitle={setTaskTitle}
                  priority={taskPriority}
                  setPriority={setTaskPriority}
                  add={addTask}
                  saving={saving}
                />

                <TaskList
                  tasks={selectedTasks.slice(0, 5)}
                  toggle={toggleTask}
                  remove={deleteTask}
                />
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>ملاحظات سريعة</h3>
                    <p>لا تدع أي فكرة تفوتك</p>
                  </div>
                  <button className="small-link" onClick={() => setTab("notes")}>
                    عرض الكل
                  </button>
                </div>

                <NoteComposer
                  title={noteTitle}
                  setTitle={setNoteTitle}
                  body={noteBody}
                  setBody={setNoteBody}
                  add={addNote}
                  saving={saving}
                />

                <div className="note-list">
                  {selectedNotes.slice(0, 3).map((n) => (
                    <div className="note-item" key={n.id}>
                      <b>{n.title}</b>
                      <p>{n.body}</p>
                    </div>
                  ))}

                  {!selectedNotes.length && (
                    <Empty text="لا توجد ملاحظات لهذا اليوم." />
                  )}
                </div>
              </section>
            </div>

            <section className="panel summary-preview">
              <div className="panel-head">
                <div>
                  <h3>ملخص يومك</h3>
                  <p>سجّل إنجازاتك وخطوتك القادمة</p>
                </div>
                <button className="small-link" onClick={() => setTab("summary")}>
                  كتابة الملخص
                </button>
              </div>

              <p className="muted">
                {currentSummary?.done || "لم تكتب ملخصًا لهذا اليوم بعد."}
              </p>
            </section>
          </>
        )}

        {tab === "tasks" && (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>كل المهام</h3>
                <p>المهام المسجلة في التاريخ المختار</p>
              </div>
              <span className="count-pill">{selectedTasks.length} مهمة</span>
            </div>

            <TaskComposer
              title={taskTitle}
              setTitle={setTaskTitle}
              priority={taskPriority}
              setPriority={setTaskPriority}
              add={addTask}
              saving={saving}
            />

            <TaskList
              tasks={selectedTasks}
              toggle={toggleTask}
              remove={deleteTask}
            />
          </section>
        )}

        {tab === "notes" && (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>دفتر الملاحظات</h3>
                <p>أفكار ومعلومات مرتبطة بالتاريخ المختار</p>
              </div>
              <span className="count-pill">{selectedNotes.length} ملاحظة</span>
            </div>

            <NoteComposer
              title={noteTitle}
              setTitle={setNoteTitle}
              body={noteBody}
              setBody={setNoteBody}
              add={addNote}
              saving={saving}
            />

            <div className="notes-grid">
              {selectedNotes.map((n) => (
                <article className="note-card" key={n.id}>
                  <button
                    className="delete-btn"
                    onClick={() => void deleteNote(n.id)}
                    aria-label="حذف الملاحظة"
                  >
                    <Trash2 size={16} />
                  </button>
                  <h4>{n.title}</h4>
                  <p>{n.body}</p>
                  <small>{n.date}</small>
                </article>
              ))}

              {!selectedNotes.length && (
                <Empty text="دفترك فارغ في هذا التاريخ. أضف أول ملاحظة!" />
              )}
            </div>
          </section>
        )}

        {tab === "summary" && (
          <section className="panel summary-form">
            <div className="panel-head">
              <div>
                <h3>الملخص اليومي</h3>
                <p>راجع يومك واكتب ما تريد تذكره</p>
              </div>
              <span className="count-pill">{date}</span>
            </div>

            <label>إيه اللي أنجزته النهارده؟</label>
            <textarea
              value={summaryDone}
              onChange={(e) => setSummaryDone(e.target.value)}
              placeholder="اكتب أهم المهام والإنجازات..."
            />

            <label>إيه اللي لسه محتاج يتعمل؟</label>
            <textarea
              value={summaryPending}
              onChange={(e) => setSummaryPending(e.target.value)}
              placeholder="اكتب المهام المؤجلة أو الخطوات القادمة..."
            />

            <label>أفكار أو ملاحظات لنفسك</label>
            <textarea
              value={summaryReflection}
              onChange={(e) => setSummaryReflection(e.target.value)}
              placeholder="إيه اللي اتعلمته؟ وإيه اللي ممكن تحسّنه؟"
            />

            <button
              className="primary-btn save-btn"
              onClick={saveSummary}
              disabled={saving}
            >
              <Check size={18} />
              {saving ? "جارٍ الحفظ..." : "حفظ الملخص"}
            </button>
          </section>
        )}

        <footer>
          © {new Date().getFullYear()} CLOUD · مساحة هادئة ليوم أكثر تنظيمًا
        </footer>
      </section>
    </main>
  );
}

function TaskComposer({
  title,
  setTitle,
  priority,
  setPriority,
  add,
  saving,
}: TaskComposerProps) {
  return (
    <div className="composer">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void add()}
        placeholder="اكتب مهمة جديدة..."
      />

      <select value={priority} onChange={(e) => setPriority(e.target.value)}>
        <option>عالية</option>
        <option>متوسطة</option>
        <option>منخفضة</option>
      </select>

      <button className="primary-btn" onClick={() => void add()} disabled={saving}>
        <Plus size={17} />
        إضافة
      </button>
    </div>
  );
}

function TaskList({ tasks, toggle, remove }: TaskListProps) {
  if (!tasks.length) {
    return (
      <Empty text="لا توجد مهام هنا حتى الآن. أضف مهمة وابدأ يومك!" />
    );
  }

  return (
    <div className="task-list">
      {tasks.map((t) => (
        <div className={`task-row ${t.done ? "is-done" : ""}`} key={t.id}>
          <button
            className="check-task"
            onClick={() => void toggle(t.id)}
            aria-label="تغيير حالة المهمة"
          >
            {t.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
          </button>

          <span className="task-title">{t.title}</span>

          <span
            className={`priority ${
              t.priority === "عالية"
                ? "high"
                : t.priority === "منخفضة"
                ? "low"
                : "medium"
            }`}
          >
            {t.priority}
          </span>

          <button
            className="delete-btn"
            onClick={() => void remove(t.id)}
            aria-label="حذف المهمة"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

function NoteComposer({
  title,
  setTitle,
  body,
  setBody,
  add,
  saving,
}: NoteComposerProps) {
  return (
    <div className="note-composer">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="عنوان الملاحظة"
      />

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="اكتب ملاحظتك هنا..."
      />

      <button
        className="primary-btn"
        onClick={() => void add()}
        disabled={saving}
      >
        <Plus size={17} />
        حفظ الملاحظة
      </button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <FileText size={25} />
      <span>{text}</span>
    </div>
  );
}
