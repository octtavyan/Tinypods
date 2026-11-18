import { useState } from "react";
import { useModels, type ModelEntry } from "../contexts/ModelsContext";
import { kvSet } from "../utils/supabase-direct";
import { toast } from "sonner@2.0.3";
import {
  Boxes,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Save,
  X,
  Pencil,
} from "lucide-react";

interface ModelsManagerProps {
  // Called after a new model creates its CMS page, so the dashboard can refresh its Pages table.
  onModelsChanged?: () => void;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const emptyDraft = (): Partial<ModelEntry> => ({
  nameEn: "",
  nameRo: "",
  size: "",
  dimensions: "",
  descriptionEn: "specifically build for your Garden Office/Air Bnb/Tiny Living",
  descriptionRo: "construită special pentru Biroul de Grădină/Air Bnb/Tiny Living",
  cardImageUrl: "",
  enabled: true,
});

export function ModelsManager({ onModelsChanged }: ModelsManagerProps) {
  const { models, saveModels } = useModels();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Partial<ModelEntry>>(emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<ModelEntry>>({});
  const [busy, setBusy] = useState(false);

  const inputCls =
    "w-full bg-black/40 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#818cf8]";
  const labelCls = "block text-xs text-[#888888] mb-1";

  // Ensure a CMS page exists for a new model so it appears in the Pages table & is editable.
  const ensureModelPage = async (id: string, slug: string, title: string) => {
    await kvSet(`page:${id}`, {
      id,
      slug,
      title,
      createdAt: new Date().toISOString(),
    });
  };

  const handleAdd = async () => {
    const nameEn = (draft.nameEn || "").trim();
    if (!nameEn) {
      toast.error("Model name (EN) is required");
      return;
    }
    const baseSlug = slugify(nameEn);
    if (!baseSlug) {
      toast.error("Could not derive a slug from that name");
      return;
    }
    // Guarantee unique slug/id against existing models.
    let slug = baseSlug;
    let n = 2;
    while (models.some((m) => m.slug === slug)) {
      slug = `${baseSlug}-${n++}`;
    }
    const id = `${slug}-detail`;

    const newModel: ModelEntry = {
      id,
      slug,
      nameEn,
      nameRo: (draft.nameRo || "").trim() || nameEn,
      enabled: draft.enabled ?? true,
      order: models.length,
      size: (draft.size || "").trim(),
      dimensions: (draft.dimensions || "").trim(),
      descriptionEn: (draft.descriptionEn || "").trim(),
      descriptionRo: (draft.descriptionRo || "").trim(),
      cardImageUrl: (draft.cardImageUrl || "").trim(),
    };

    setBusy(true);
    try {
      await ensureModelPage(id, slug, nameEn);
      const ok = await saveModels([...models, newModel]);
      if (ok) {
        toast.success(`Model "${nameEn}" added — edit its detail page content in the Pages table.`, {
          duration: 6000,
        });
        setAdding(false);
        setDraft(emptyDraft());
        onModelsChanged?.();
      } else {
        toast.error("Failed to save the model registry");
      }
    } catch {
      toast.error("Failed to add model");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (m: ModelEntry) => {
    setEditingId(m.id);
    setEditDraft({ ...m });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setBusy(true);
    try {
      const next = models.map((m) =>
        m.id === editingId
          ? {
              ...m,
              nameEn: (editDraft.nameEn || "").trim() || m.nameEn,
              nameRo: (editDraft.nameRo || "").trim() || m.nameRo,
              size: (editDraft.size ?? m.size).trim(),
              dimensions: (editDraft.dimensions ?? m.dimensions).trim(),
              descriptionEn: (editDraft.descriptionEn ?? m.descriptionEn).trim(),
              descriptionRo: (editDraft.descriptionRo ?? m.descriptionRo).trim(),
              cardImageUrl: (editDraft.cardImageUrl ?? m.cardImageUrl).trim(),
            }
          : m
      );
      const ok = await saveModels(next);
      if (ok) {
        // Keep the CMS page title in sync with the model name.
        const edited = next.find((m) => m.id === editingId);
        if (edited) await ensureModelPage(edited.id, edited.slug, edited.nameEn);
        toast.success("Model updated");
        setEditingId(null);
        onModelsChanged?.();
      } else {
        toast.error("Failed to save changes");
      }
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setBusy(false);
    }
  };

  const toggleEnabled = async (m: ModelEntry) => {
    setBusy(true);
    const next = models.map((x) => (x.id === m.id ? { ...x, enabled: !x.enabled } : x));
    const ok = await saveModels(next);
    if (ok) toast.success(`${m.nameEn} is now ${!m.enabled ? "visible" : "hidden"}`);
    else toast.error("Failed to update visibility");
    setBusy(false);
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= models.length) return;
    const next = [...models];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    const ok = await saveModels(next);
    if (!ok) toast.error("Failed to reorder");
    setBusy(false);
  };

  const remove = async (m: ModelEntry) => {
    if (m.builtin) {
      toast.error("Built-in models can't be deleted (they can be hidden instead)");
      return;
    }
    if (!window.confirm(`Delete "${m.nameEn}"? This removes it from the menu and landing page. Its detail page content stays in the CMS.`)) {
      return;
    }
    setBusy(true);
    const ok = await saveModels(models.filter((x) => x.id !== m.id));
    if (ok) {
      toast.success(`"${m.nameEn}" removed`);
      onModelsChanged?.();
    } else {
      toast.error("Failed to remove model");
    }
    setBusy(false);
  };

  return (
    <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-6 mb-8">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Boxes className="w-5 h-5 text-[#818cf8]" />
          <h2 className="text-white">Models</h2>
          <span className="text-xs text-[#888888]">({models.length})</span>
        </div>
        {!adding && (
          <button
            onClick={() => { setAdding(true); setDraft(emptyDraft()); }}
            className="flex items-center gap-2 px-4 py-2 bg-[#4f46e5] hover:bg-[#4338ca] rounded-lg text-white text-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Model
          </button>
        )}
      </div>
      <p className="text-[#888888] text-sm mb-5">
        Models appear in the header "Models" dropdown and on the landing page. When more than 2 are
        visible, the landing cards become smaller and horizontally scrollable. Adding a model also
        creates an editable detail page in the Pages table above.
      </p>

      {/* Add form */}
      {adding && (
        <div className="bg-black/30 border border-[#818cf8]/30 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Name (EN) *</label>
              <input className={inputCls} value={draft.nameEn || ""} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} placeholder="e.g. Nova" />
            </div>
            <div>
              <label className={labelCls}>Name (RO)</label>
              <input className={inputCls} value={draft.nameRo || ""} onChange={(e) => setDraft({ ...draft, nameRo: e.target.value })} placeholder="optional" />
            </div>
            <div>
              <label className={labelCls}>Size</label>
              <input className={inputCls} value={draft.size || ""} onChange={(e) => setDraft({ ...draft, size: e.target.value })} placeholder="e.g. 24 sqm" />
            </div>
            <div>
              <label className={labelCls}>Dimensions</label>
              <input className={inputCls} value={draft.dimensions || ""} onChange={(e) => setDraft({ ...draft, dimensions: e.target.value })} placeholder="e.g. 3.2m by 7m by 3.2m in height" />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Card image URL (optional)</label>
              <input className={inputCls} value={draft.cardImageUrl || ""} onChange={(e) => setDraft({ ...draft, cardImageUrl: e.target.value })} placeholder="https://... (landing card background)" />
            </div>
            <div>
              <label className={labelCls}>Short description (EN)</label>
              <input className={inputCls} value={draft.descriptionEn || ""} onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Short description (RO)</label>
              <input className={inputCls} value={draft.descriptionRo || ""} onChange={(e) => setDraft({ ...draft, descriptionRo: e.target.value })} />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleAdd} disabled={busy} className="flex items-center gap-2 px-4 py-2 bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-50 rounded-lg text-white text-sm transition-colors">
              <Save className="w-4 h-4" /> {busy ? "Saving..." : "Save Model"}
            </button>
            <button onClick={() => { setAdding(false); setDraft(emptyDraft()); }} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors">
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Models list */}
      <div className="space-y-3">
        {models.map((m, index) => (
          <div key={m.id} className="bg-black/30 border border-gray-800 rounded-lg p-4">
            {editingId === m.id ? (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Name (EN)</label>
                    <input className={inputCls} value={editDraft.nameEn || ""} onChange={(e) => setEditDraft({ ...editDraft, nameEn: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>Name (RO)</label>
                    <input className={inputCls} value={editDraft.nameRo || ""} onChange={(e) => setEditDraft({ ...editDraft, nameRo: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>Size</label>
                    <input className={inputCls} value={editDraft.size || ""} onChange={(e) => setEditDraft({ ...editDraft, size: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>Dimensions</label>
                    <input className={inputCls} value={editDraft.dimensions || ""} onChange={(e) => setEditDraft({ ...editDraft, dimensions: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Card image URL</label>
                    <input className={inputCls} value={editDraft.cardImageUrl || ""} onChange={(e) => setEditDraft({ ...editDraft, cardImageUrl: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>Short description (EN)</label>
                    <input className={inputCls} value={editDraft.descriptionEn || ""} onChange={(e) => setEditDraft({ ...editDraft, descriptionEn: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelCls}>Short description (RO)</label>
                    <input className={inputCls} value={editDraft.descriptionRo || ""} onChange={(e) => setEditDraft({ ...editDraft, descriptionRo: e.target.value })} />
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-4">
                  <button onClick={saveEdit} disabled={busy} className="flex items-center gap-2 px-4 py-2 bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-50 rounded-lg text-white text-sm transition-colors">
                    <Save className="w-4 h-4" /> {busy ? "Saving..." : "Save"}
                  </button>
                  <button onClick={() => setEditingId(null)} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors">
                    <X className="w-4 h-4" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 flex-wrap">
                {/* Reorder */}
                <div className="flex flex-col">
                  <button onClick={() => move(index, -1)} disabled={index === 0 || busy} className="text-gray-500 hover:text-white disabled:opacity-20 transition-colors" aria-label="Move up">
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button onClick={() => move(index, 1)} disabled={index === models.length - 1 || busy} className="text-gray-500 hover:text-white disabled:opacity-20 transition-colors" aria-label="Move down">
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 min-w-[180px]">
                  <div className="flex items-center gap-2">
                    <span className="text-white">{m.nameEn}</span>
                    {m.builtin && <span className="text-[10px] uppercase tracking-wide bg-white/10 text-white/60 px-1.5 py-0.5 rounded">built-in</span>}
                    {!m.enabled && <span className="text-[10px] uppercase tracking-wide bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded">hidden</span>}
                  </div>
                  <div className="text-xs text-[#888888] mt-0.5">
                    /model/{m.slug}{m.size ? ` · ${m.size}` : ""}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleEnabled(m)} disabled={busy} title={m.enabled ? "Hide" : "Show"} className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                    {m.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => startEdit(m)} disabled={busy} title="Edit" className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(m)} disabled={busy || m.builtin} title={m.builtin ? "Built-in models can't be deleted" : "Delete"} className="p-2 text-red-400/70 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-20 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
