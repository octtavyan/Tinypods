import { useState } from "react";
import { useModels, type ModelEntry } from "../contexts/ModelsContext";
import { kvSet } from "../utils/supabase-direct";
import { buildDefaultModelSection } from "../utils/model-defaults";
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
  FolderOpen,
} from "lucide-react";

interface ModelsManagerProps {
  // Open a model's page editor (where all its settings — card + gallery + prices — live).
  onEditPage: (pageId: string) => void;
  // Called after add/delete so the dashboard can refresh its Pages list.
  onModelsChanged?: () => void;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ModelsManager({ onEditPage, onModelsChanged }: ModelsManagerProps) {
  const { models, saveModels } = useModels();
  const [open, setOpen] = useState(true); // folder open by default
  const [adding, setAdding] = useState(false);
  const [newNameEn, setNewNameEn] = useState("");
  const [newNameRo, setNewNameRo] = useState("");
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
    const nameEn = newNameEn.trim();
    if (!nameEn) {
      toast.error("Model name (EN) is required");
      return;
    }
    const baseSlug = slugify(nameEn);
    if (!baseSlug) {
      toast.error("Could not derive a slug from that name");
      return;
    }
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
      nameRo: newNameRo.trim() || nameEn,
      enabled: true,
      order: models.length,
      size: "",
      dimensions: "",
      descriptionEn: "specifically build for your Garden Office/Air Bnb/Tiny Living",
      descriptionRo: "construită special pentru Biroul de Grădină/Air Bnb/Tiny Living",
      cardImageUrl: "",
    };

    setBusy(true);
    try {
      await ensureModelPage(id, slug, nameEn);
      // Seed a complete "Model Details" section so the page editor shows every
      // section the built-in models have (prices, specs, gallery, timeline…).
      const { sectionKey, record } = buildDefaultModelSection(newModel);
      await kvSet(sectionKey, record);
      const ok = await saveModels([...models, newModel]);
      if (ok) {
        toast.success(`Model "${nameEn}" created. Opening its page to add photos, details & prices…`, { duration: 5000 });
        setAdding(false);
        setNewNameEn("");
        setNewNameRo("");
        onModelsChanged?.();
        // Jump straight into the model's page editor to fill in the rest.
        onEditPage(id);
      } else {
        toast.error("Failed to save the model registry");
      }
    } catch {
      toast.error("Failed to add model");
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
    <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 overflow-hidden mb-8">
      {/* Folder header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-800 bg-[#141414]">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-3 text-left group"
          aria-expanded={open}
        >
          {open ? <FolderOpen className="w-5 h-5 text-[#818cf8]" /> : <Boxes className="w-5 h-5 text-[#818cf8]" />}
          <span className="text-white font-medium">Models</span>
          <span className="text-xs text-[#888888]">({models.length})</span>
          <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button
          onClick={() => { setOpen(true); setAdding(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-[#4f46e5] hover:bg-[#4338ca] rounded-lg text-white text-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Model
        </button>
      </div>

      {open && (
        <div className="p-4">
          <p className="text-[#888888] text-sm mb-4 px-2">
            Each model is its own page. Click <span className="text-white">Edit Page</span> to manage
            everything in one place — the landing thumbnail image &amp; card details, the gallery,
            prices and description. Models appear in the header "Models" dropdown; when more than 2
            are visible, the landing cards become smaller and horizontally scrollable.
          </p>

          {/* Add form (minimal — the rest is filled on the model's page) */}
          {adding && (
            <div className="bg-black/30 border border-[#818cf8]/30 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Name (EN) *</label>
                  <input className={inputCls} value={newNameEn} onChange={(e) => setNewNameEn(e.target.value)} placeholder="e.g. Nova" autoFocus />
                </div>
                <div>
                  <label className={labelCls}>Name (RO)</label>
                  <input className={inputCls} value={newNameRo} onChange={(e) => setNewNameRo(e.target.value)} placeholder="optional" />
                </div>
              </div>
              <div className="flex items-center gap-3 mt-4">
                <button onClick={handleAdd} disabled={busy} className="flex items-center gap-2 px-4 py-2 bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-50 rounded-lg text-white text-sm transition-colors">
                  <Save className="w-4 h-4" /> {busy ? "Creating..." : "Create & Edit"}
                </button>
                <button onClick={() => { setAdding(false); setNewNameEn(""); setNewNameRo(""); }} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors">
                  <X className="w-4 h-4" /> Cancel
                </button>
              </div>
            </div>
          )}

          {/* Models list */}
          <div className="space-y-2">
            {models.map((m, index) => (
              <div key={m.id} className="bg-black/30 border border-gray-800 rounded-lg p-3 flex items-center gap-4 flex-wrap">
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
                  <button onClick={() => onEditPage(m.id)} className="flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors">
                    <Pencil className="w-3.5 h-3.5" /> Edit Page
                  </button>
                  <button onClick={() => toggleEnabled(m)} disabled={busy} title={m.enabled ? "Hide" : "Show"} className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                    {m.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => remove(m)} disabled={busy || m.builtin} title={m.builtin ? "Built-in models can't be deleted" : "Delete"} className="p-2 text-red-400/70 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-20 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
